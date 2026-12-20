"""Tells the owner about new events: which ones (here), in what words (``text``), by what means (``channels``)."""

from __future__ import annotations

import logging
import sqlite3
from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any, Literal

from .. import config, db, repo, settings
from ..models import KST, Event, now_iso
from .channels import SENDERS, AlertError, Message, deliver
from .text import describe, summarize

__all__ = ["AlertError", "DispatchResult", "describe", "dispatch", "send_test"]

log = logging.getLogger(__name__)

Picked = list[tuple[Event, dict[str, Any]]]  # an event and its complex, as ``describe`` wants it


@dataclass
class DispatchResult:
    sent: int = 0  # events that arrived as their own message
    summarized: int = 0  # events that arrived as part of the summary
    skipped: Literal["disabled", "no_match", "quiet_hours", "no_channel"] | None = None  # nothing to send, by design
    errors: list[str] = field(default_factory=list)  # Korean, free of secrets


def dispatch(events: Iterable[Event], db_path: Path | str | None = None) -> DispatchResult:
    """Send what the settings ask for and mark what arrived. Never raises: no sweep may fail over an alert."""
    result = DispatchResult()
    try:
        _dispatch(events, db_path, result)
    except Exception as exc:
        log.exception("dispatch failed")
        result.errors.append(f"알림을 처리하지 못했습니다. ({type(exc).__name__})")
    log.info("alerts: %s", result)
    return result


def send_test(channel: str, db_path: Path | str | None = None) -> None:
    """Send a test message, also when the channel is switched off or it is a quiet hour."""
    if channel not in SENDERS:
        raise AlertError(f"알 수 없는 알림 채널입니다: {channel}")
    with db.session(db_path) as conn:
        cfg = settings.load(conn)["channels"][channel]
    if problem := deliver(channel, cfg, Message("알림 테스트", "이 메시지가 보이면 새 매물 알림을 받을 수 있습니다.")):
        raise AlertError(problem)


def _dispatch(events: Iterable[Event], db_path: Path | str | None, result: DispatchResult) -> None:
    with db.session(db_path) as conn:
        conf = settings.load(conn)
        rules = conf["alerts"]
        picked = _pick(conn, events, rules)
    channels = {name: conf["channels"][name] for name in SENDERS if conf["channels"][name]["enabled"]}
    if not rules["enabled"]:
        result.skipped = "disabled"
    elif not picked:
        result.skipped = "no_match"
    elif _is_quiet(rules["quiet"], _now()):
        result.skipped = "quiet_hours"
    elif not channels:
        result.skipped = "no_channel"
    if result.skipped:
        return

    single, rest = picked[: rules["max_individual"]], picked[rules["max_individual"] :]
    messages = [_message(event, place) for event, place in single]
    if rest:
        messages.append(Message(*summarize(rest, after_others=bool(single))))

    arrived: set[int] = set()  # positions in ``messages``
    for name, cfg in channels.items():
        arrived |= _send_all(name, cfg, messages, result.errors)

    result.sent = sum(i < len(single) for i in arrived)
    told = [event for i, (event, _) in enumerate(single) if i in arrived]
    if len(single) in arrived:
        result.summarized = len(rest)
        told += [event for event, _ in rest]
    at = now_iso()
    with db.session(db_path) as conn:
        conn.executemany("UPDATE events SET notified_at = ? WHERE id = ?", [(at, event.id) for event in told])


def _pick(conn: sqlite3.Connection, events: Iterable[Event], rules: dict[str, Any]) -> Picked:
    """The events the owner asked for and has not been told yet: important ones first, then by rank."""
    events = list(events)
    places = {
        row["unit_type_id"]: dict(row)
        for row in conn.execute(
            "SELECT u.id AS unit_type_id, u.pyeong_type, c.* FROM unit_types u JOIN complexes c USING (complex_no)"
        )
    }
    lowest = {unit_type: snap.min_price for unit_type, snap in repo.latest_snapshots(conn).items()}
    oldest = min((event.id for event in events if event.id), default=0)
    told = {r["id"] for r in conn.execute("SELECT id FROM events WHERE id >= ? AND notified_at IS NOT NULL", (oldest,))}

    def wanted(event: Event) -> bool:
        place, limit = places.get(event.unit_type_id), rules["max_price"]
        return (
            place is not None
            and event.id not in told
            and rules["kinds"][event.kind]
            and (place["rank"] <= rules["top_n"] or place["complex_no"] in rules["watch"])
            and (limit is None or event.price is None or event.price <= limit)
        )

    picked = [
        (event, {**places[event.unit_type_id], "min_price": lowest.get(event.unit_type_id)})
        for event in events
        if wanted(event)
    ]
    return sorted(picked, key=lambda item: (not item[0].important, item[1]["rank"]))


def _message(event: Event, place: dict[str, Any]) -> Message:
    no = place["complex_no"]
    return Message(
        *describe(event, place),
        place=" ".join(filter(None, [place["district"], place["dong"]])),
        url=f"http://127.0.0.1:{config.PORT}/#/complex/{no}",
        link=f"https://fin.land.naver.com/complexes/{no}",
    )


def _send_all(channel: str, cfg: dict[str, Any], messages: list[Message], errors: list[str]) -> set[int]:
    """Send every message by one channel and return the positions of those that arrived."""
    arrived, misses = set(), 0
    for i, message in enumerate(messages):
        problem = deliver(channel, cfg, message)
        if problem is None:
            arrived.add(i)
            misses = 0
            continue
        log.warning("%s", problem)
        if problem not in errors:
            errors.append(problem)
        misses += 1
        if misses == 2:  # the channel is down: do not wait for a timeout on every message
            break
    return arrived


def _now() -> datetime:
    return datetime.now(KST)


def _is_quiet(quiet: dict[str, Any], now: datetime) -> bool:
    start, end, at = quiet["start"], quiet["end"], now.strftime("%H:%M")
    if not quiet["enabled"]:
        return False
    return start <= at < end if start <= end else at >= start or at < end
