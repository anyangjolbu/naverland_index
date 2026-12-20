"""Start the monitor: python run.py [--no-browser]

Serves http://127.0.0.1:5959 and keeps checking prices while it runs. The very first start fills
the database, which takes a few minutes.
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import sys
import threading
import time
import webbrowser
from logging.handlers import RotatingFileHandler
from urllib.error import URLError
from urllib.request import urlopen

import uvicorn

from server import config, db

URL = f"http://127.0.0.1:{config.PORT}"
PID_FILE = config.DATA_DIR / "server.pid"
log = logging.getLogger("run")


def setup_logging() -> None:
    config.LOG_DIR.mkdir(parents=True, exist_ok=True)
    handlers: list[logging.Handler] = [
        RotatingFileHandler(config.LOG_DIR / "server.log", maxBytes=5_000_000, backupCount=3, encoding="utf-8")
    ]
    if sys.stderr is not None:  # pythonw.exe has no console
        handlers.append(logging.StreamHandler())
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s", handlers=handlers)
    for noisy in ("httpx", "httpcore", "apscheduler"):
        logging.getLogger(noisy).setLevel(logging.WARNING)


def already_running() -> bool:
    try:
        with urlopen(f"{URL}/api/health", timeout=2) as r:
            return bool(json.load(r).get("ok"))
    except (URLError, OSError, ValueError):
        return False


def prepare_database() -> None:
    """Fill the database on the first start. Later starts only pick up what an interrupted one left."""
    from server import collector, importer, index_calc
    from server.sources.richgo import RichgoSource, SourceError

    db.init_db()
    with db.session() as conn:
        usable = conn.execute("SELECT 1 FROM index_daily LIMIT 1").fetchone() is not None
    if not usable:
        log.info("처음 실행이라 과거 기록을 채웁니다. 몇 분 걸립니다.")

    source = RichgoSource()
    try:
        collector.bootstrap(source, progress=log.info)
    except SourceError as e:
        if not usable:
            raise
        log.warning("아직 채우지 못한 단지가 있습니다. 다음 실행 때 이어서 채웁니다: %s", e)
    finally:
        source.close()

    if not usable:
        with db.session() as conn:
            for backup in sorted(config.DATA_DIR.glob("railway_backup_*"))[-1:]:
                log.info("예전 웹사이트 기록 %d일치를 가져왔습니다.", importer.import_v1(conn, backup))
            index_calc.rebuild(conn)


def open_when_ready(server: uvicorn.Server) -> None:
    while not server.started:
        if server.should_exit:
            return
        time.sleep(0.1)
    webbrowser.open(URL)


def main() -> int:
    parser = argparse.ArgumentParser(description="서울 59㎡ 호가 모니터")
    parser.add_argument("--no-browser", action="store_true", help="브라우저를 열지 않는다")
    args = parser.parse_args()

    if already_running():
        if not args.no_browser:
            webbrowser.open(URL)
        return 0

    setup_logging()
    try:
        prepare_database()

        from server.main import create_app

        server = uvicorn.Server(
            # log_config=None: uvicorn's own handlers fail without a console
            uvicorn.Config(create_app(), host=config.HOST, port=config.PORT, log_config=None, access_log=False, timeout_graceful_shutdown=3)
        )
        if not args.no_browser:
            threading.Thread(target=open_when_ready, args=(server,), daemon=True).start()
        PID_FILE.write_text(str(os.getpid()))
        log.info("%s 에서 실행합니다.", URL)
        server.run()
        return 0 if server.started else 1
    except Exception:
        log.exception("시작하지 못했습니다")
        return 1
    finally:
        PID_FILE.unlink(missing_ok=True)


if __name__ == "__main__":
    sys.exit(main())
