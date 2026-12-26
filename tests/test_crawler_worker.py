from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from server.crawler_worker import hot_interval_seconds, next_run

KST = ZoneInfo("Asia/Seoul")


def test_next_run_uses_next_scheduled_kst_hour(monkeypatch) -> None:
    monkeypatch.setenv("NAVERLAND_CRAWL_HOURS", "0,6,12,18")
    assert next_run(datetime(2026, 12, 26, 21, 0, tzinfo=KST)) == datetime(2026, 12, 27, 0, 10, tzinfo=KST)
    assert next_run(datetime(2026, 12, 26, 7, 0, tzinfo=KST)) == datetime(2026, 12, 26, 12, 10, tzinfo=KST)
    assert next_run(datetime(2026, 12, 26, 13, 30, tzinfo=KST)) == datetime(2026, 12, 26, 18, 10, tzinfo=KST)


def test_hot_interval_scales_with_watchlist(monkeypatch) -> None:
    monkeypatch.setenv("NAVERLAND_HOT_MINUTES", "5")
    assert hot_interval_seconds(1) == 300.0
    assert hot_interval_seconds(2) == 300.0
    assert hot_interval_seconds(4) == 600.0  # 5 + 2*2.5 = 10분
    monkeypatch.setenv("NAVERLAND_HOT_MINUTES", "0")
    assert hot_interval_seconds(1) == 0.0
