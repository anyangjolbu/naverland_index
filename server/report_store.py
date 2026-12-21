"""Immutable frozen weekly report archive store (`reports/YYYY-WXX.json`).

Published weekly reports are saved as static JSON snapshots inside ``reports/`` so past
issues remain frozen exactly as evaluated when published. New issues are created only when
explicitly published (never overwritten automatically by background crawls).
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from . import config

ISSUE_ID_RE = re.compile(r"^\d{4}-W\d{2}$")


def _dir(reports_dir: Path | str | None = None) -> Path:
    return Path(reports_dir) if reports_dir is not None else config.REPORTS_DIR


def is_valid_issue_id(issue_id: str) -> bool:
    return bool(ISSUE_ID_RE.match(issue_id or ""))


def list_issues(reports_dir: Path | str | None = None) -> list[dict[str, Any]]:
    """Return metadata for all published frozen weekly issues, newest first."""
    base = _dir(reports_dir)
    if not base.exists():
        return []
    out: list[dict[str, Any]] = []
    for p in sorted(base.glob("*.json"), reverse=True):
        issue_id = p.stem
        if not is_valid_issue_id(issue_id):
            continue
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        hl = data.get("headline") or {}
        out.append(
            {
                "issue_id": data.get("issue_id") or issue_id,
                "week_label": data.get("week_label") or issue_id,
                "as_of": data.get("as_of") or "",
                "published_at": data.get("published_at") or data.get("generated_at") or "",
                "title": data.get("title") or hl.get("title") or "",
                "primary_window": hl.get("primary_window") or "",
                "model_version": data.get("model_version") or "v3-8factor",
                "frozen": True,
            }
        )
    out.sort(key=lambda x: x["issue_id"], reverse=True)
    return out


def load_issue(issue_id: str | None = None, reports_dir: Path | str | None = None) -> dict[str, Any] | None:
    """Load a specific frozen issue or the latest published issue. Returns None if missing."""
    base = _dir(reports_dir)
    if not base.exists():
        return None
    if issue_id is None:
        issues = list_issues(base)
        if not issues:
            return None
        issue_id = issues[0]["issue_id"]
    if not is_valid_issue_id(issue_id):
        return None
    target = base / f"{issue_id}.json"
    if not target.exists():
        return None
    try:
        data = json.loads(target.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    data.setdefault("issue_id", issue_id)
    data["frozen"] = True
    return data


def save_issue(
    issue_id: str,
    payload: dict[str, Any],
    reports_dir: Path | str | None = None,
    *,
    overwrite: bool = False,
) -> Path:
    """Persist a frozen weekly report JSON snapshot. Refuses to overwrite unless explicit."""
    if not is_valid_issue_id(issue_id):
        raise ValueError(f"올바른 발행호 형식이 아닙니다 (YYYY-WXX): {issue_id}")
    base = _dir(reports_dir)
    base.mkdir(parents=True, exist_ok=True)
    target = base / f"{issue_id}.json"
    if target.exists() and not overwrite:
        raise FileExistsError(f"이미 발행된 고정 리포트가 존재합니다: {issue_id}")
    snapshot = dict(payload)
    snapshot["issue_id"] = issue_id
    snapshot["frozen"] = True
    snapshot.setdefault("published_at", snapshot.get("generated_at"))
    target.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8")
    return target
