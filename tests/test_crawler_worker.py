from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from server.crawler_worker import next_run

KST = ZoneInfo("Asia/Seoul")


def test_next_run_uses_next_scheduled_kst_hour(monkeypatch) -> None:
    monkeypatch.setenv("NAVERLAND_CRAWL_HOURS", "8,14,20")
    assert next_run(datetime(2026, 12, 26, 21, 0, tzinfo=KST)) == datetime(2026, 12, 27, 8, 10, tzinfo=KST)
    assert next_run(datetime(2026, 12, 26, 7, 0, tzinfo=KST)) == datetime(2026, 12, 26, 8, 10, tzinfo=KST)
    assert next_run(datetime(2026, 12, 26, 13, 30, tzinfo=KST)) == datetime(2026, 12, 26, 14, 10, tzinfo=KST)
