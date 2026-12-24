"""How opening the 3D walk went on a visitor's device: how far it got, how long each step took and why it stopped.

The walk can fail on a phone nobody here holds. These few technical values are kept, the last KEEP of them, in one
small file beside the database. Nothing about the visitor is stored: no address, no account, no place they walked to."""

from __future__ import annotations

import json
import threading
import time
from collections import deque
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

KEEP = 60  # reports in the file
LARGEST = 4000  # bytes of one report
PER_MINUTE = 20  # reports from everybody together; more is not people opening the walk
WORDS = {"version": 16, "result": 12, "at": 30, "cause": 160, "note": 40, "screen": 24, "system": 120}
NUMBERS = {"level": 9, "seconds": 9999}
KST = timezone(timedelta(hours=9))


class TourTrace:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.lock = threading.Lock()
        self.recent: deque[float] = deque()

    def read(self) -> list[dict[str, Any]]:
        """The newest report first."""
        try:
            rows = json.loads(self.path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return []
        return rows if isinstance(rows, list) else []

    def busy(self) -> bool:
        now = time.monotonic()
        with self.lock:
            while self.recent and now - self.recent[0] > 60:
                self.recent.popleft()
            if len(self.recent) >= PER_MINUTE:
                return True
            self.recent.append(now)
        return False

    def add(self, report: dict[str, Any]) -> None:
        row = clean(report)
        with self.lock:
            rows = [row, *self.read()][:KEEP]
            fresh = self.path.with_suffix(".new")
            fresh.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
            fresh.replace(self.path)


def clean(report: dict[str, Any]) -> dict[str, Any]:
    """Only the known values, each cut to its length. Raises ValueError if it is not a report."""
    if not isinstance(report, dict) or not isinstance(report.get("result"), str):
        raise ValueError("result 가 필요합니다")
    row: dict[str, Any] = {"received": datetime.now(KST).isoformat(timespec="seconds")}
    for key, most in WORDS.items():
        row[key] = "".join(c for c in str(report.get(key) or "") if c.isprintable())[:most]
    for key, most in NUMBERS.items():
        value = report.get(key)
        row[key] = min(most, max(0, value)) if isinstance(value, (int, float)) and value == value else None
    steps = report.get("steps")
    row["steps"] = [
        [str(name)[:30], min(999999, max(0, int(ms)))]
        for name, ms in (s for s in (steps if isinstance(steps, list) else [])[:12] if isinstance(s, list) and len(s) == 2)
        if isinstance(ms, (int, float)) and ms == ms
    ]
    return row
