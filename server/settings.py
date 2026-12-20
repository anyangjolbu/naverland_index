"""User settings: defaults, validation, and the view that may leave the server.

Stored as two JSON values, ``alerts`` and ``channels``. Whatever is missing there has its default.
"""

from __future__ import annotations

import copy
import re
import sqlite3
from collections.abc import Callable
from typing import Any

from . import repo
from .models import EVENT_KINDS

DEFAULTS: dict[str, Any] = {
    "alerts": {
        "enabled": True,
        "kinds": {kind: True for kind in EVENT_KINDS},
        "top_n": 30,
        "watch": [],
        "max_price": None,
        "quiet": {"enabled": True, "start": "23:00", "end": "08:00"},
        "max_individual": 5,
    },
    "channels": {
        "windows": {"enabled": True},
        "telegram": {"enabled": False, "bot_token": "", "chat_id": ""},
        "discord": {"enabled": False, "webhook_url": ""},
    },
}

# (channel, secret, flag that stands in for it outside the server)
SECRETS = (("telegram", "bot_token", "bot_token_set"), ("discord", "webhook_url", "webhook_url_set"))


class SettingsError(ValueError):
    """A change was refused. The message is Korean, for the owner, and never repeats a secret."""


def load(conn: sqlite3.Connection) -> dict[str, Any]:
    """The full settings, secrets included. Use ``public`` before they leave the server."""
    return {part: _overlay(default, repo.get_setting(conn, part, {})) for part, default in DEFAULTS.items()}


def save(conn: sqlite3.Connection, patch: dict[str, Any]) -> dict[str, Any]:
    """Apply a partial change, all of it or nothing, and return the full settings like ``load``."""
    merged = _merge(load(conn), patch)
    if "watch" in patch.get("alerts", {}):
        known = {row["complex_no"] for row in conn.execute("SELECT complex_no FROM complexes")}
        if unknown := [no for no in merged["alerts"]["watch"] if no not in known]:
            raise SettingsError(f"관심 단지: 목록에 없는 단지 번호입니다 ({', '.join(unknown)}).")
    for part, value in merged.items():
        repo.set_setting(conn, part, value)
    return merged


def public(settings: dict[str, Any]) -> dict[str, Any]:
    """A copy that says whether a secret is set, but not what it is."""
    shown = copy.deepcopy(settings)
    for channel, secret, flag in SECRETS:
        shown["channels"][channel][flag] = bool(shown["channels"][channel].pop(secret))
    return shown


def _overlay(default: Any, stored: Any) -> Any:
    """Stored values over the defaults. Keys this version does not know are dropped."""
    if not isinstance(default, dict):
        return stored
    return {key: _overlay(value, stored[key]) if key in stored else copy.deepcopy(value) for key, value in default.items()}


# ── validation ──────────────────────────────────────────────────────────────

Check = Callable[[Any], Any]  # returns the clean value or raises ValueError with the reason


def _flag(value: Any) -> bool:
    if not isinstance(value, bool):
        raise ValueError("켬(true) 또는 끔(false)이어야 합니다.")
    return value


def _whole(low: int, high: int) -> Check:
    def check(value: Any) -> int:
        if not isinstance(value, int) or isinstance(value, bool) or not low <= value <= high:
            raise ValueError(f"{low:,}에서 {high:,} 사이의 정수여야 합니다.")
        return value

    return check


def _max_price(value: Any) -> int | None:
    # The range catches prices given in 억 or in 원, which would silently block every alert or none.
    if value is None or (isinstance(value, int) and 1_000 <= value <= 10_000_000):
        return value
    raise ValueError("만원 단위의 정수여야 합니다. 예를 들어 23억은 230000 입니다. 제한을 없애려면 비워 두세요.")


def _watch(value: Any) -> list[str]:
    if not isinstance(value, list) or not all(isinstance(no, str) for no in value):
        raise ValueError("단지 번호(문자열)의 목록이어야 합니다.")
    return list(dict.fromkeys(value))


def _text(pattern: str, reason: str) -> Check:
    def check(value: Any) -> str:
        text = value.strip() if isinstance(value, str) else None  # pasted values often bring a line break
        if text is None or not re.fullmatch(pattern, text, re.ASCII):
            raise ValueError(reason)
        return text

    return check


_clock = _text(r"([01]\d|2[0-3]):[0-5]\d", "23:00 처럼 시:분(HH:MM) 형식이어야 합니다.")

# The last three accept an empty text, which clears the value.
_FIELDS: dict[str, tuple[str, Check]] = {
    "alerts.enabled": ("알림", _flag),
    "alerts.kinds.new_listing": ("신규 매물 알림", _flag),
    "alerts.kinds.new_low": ("최저가 하락 알림", _flag),
    "alerts.kinds.new_deal": ("실거래 알림", _flag),
    "alerts.top_n": ("알림 대상 상위 단지 수", _whole(0, 1_000)),
    "alerts.watch": ("관심 단지", _watch),
    "alerts.max_price": ("알림 최고 가격", _max_price),
    "alerts.quiet.enabled": ("조용한 시간", _flag),
    "alerts.quiet.start": ("조용한 시간 시작", _clock),
    "alerts.quiet.end": ("조용한 시간 끝", _clock),
    "alerts.max_individual": ("한 번에 보낼 개별 알림 수", _whole(0, 20)),
    "channels.windows.enabled": ("윈도우 알림", _flag),
    "channels.telegram.enabled": ("텔레그램 알림", _flag),
    "channels.discord.enabled": ("디스코드 알림", _flag),
    "channels.telegram.bot_token": (
        "텔레그램 봇 토큰",
        _text(r"(\d{5,20}:[\w-]{30,100})?", "형식이 다릅니다. @BotFather 가 알려 준 '숫자:영문과 숫자' 전체를 붙여 넣어 주세요."),
    ),
    "channels.telegram.chat_id": (
        "텔레그램 채팅 ID",
        _text(r"(-?\d{1,20}|@[A-Za-z]\w{3,31})?", "숫자(그룹은 -로 시작) 또는 @채널이름 이어야 합니다."),
    ),
    "channels.discord.webhook_url": (
        "디스코드 웹훅 주소",
        _text(
            r"(https://(discord|discordapp)\.com/api/webhooks/\d+/[\w-]+)?",
            "https://discord.com/api/webhooks/… 형태여야 합니다. 디스코드에서 '웹훅 URL 복사'로 복사해 주세요.",
        ),
    ),
}

# Part of what ``public`` returns, so a client that sends back what it got is not refused.
_IGNORED = {f"channels.{channel}.{flag}" for channel, _, flag in SECRETS}


def _merge(current: dict[str, Any], patch: Any, path: str = "") -> dict[str, Any]:
    if not isinstance(patch, dict):
        raise SettingsError(f"설정 형식이 잘못됐습니다: {path or '전체'} 값은 객체여야 합니다.")
    merged = dict(current)
    for key, value in patch.items():
        here = f"{path}.{key}" if path else str(key)
        if here in _FIELDS:
            label, check = _FIELDS[here]
            try:
                merged[key] = check(value)
            except ValueError as exc:
                raise SettingsError(f"{label}: {exc}") from None
        elif isinstance(current.get(key), dict):
            merged[key] = _merge(current[key], value, here)
        elif here not in _IGNORED:
            raise SettingsError(f"알 수 없는 설정 항목입니다: {here}")
    return merged
