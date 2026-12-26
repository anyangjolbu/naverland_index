"""네이버 부동산 호가 수집기 — Windows 작업 표시줄/트레이 GUI.

집 PC IP 에서 fin.land.naver.com 호가를 긁어 Railway 앱으로 보내고,
Railway 에 저장된 전체 단지의 최신화 현황을 대시보드로 보여준다.
실행:  python naver_crawler.py   (또는 scripts\\naver_crawler.bat)
"""

from __future__ import annotations

import argparse
import ctypes
import json
import queue
import threading
import time
import tkinter as tk
from datetime import date, datetime
from pathlib import Path
from tkinter import messagebox, ttk
from typing import Any

import customtkinter as ctk
import httpx
from PIL import Image, ImageDraw, ImageTk

from server import config
from server.naver_offers import NaverBlocked, NaverClient, NaverError, _seeds, push_offers

try:  # 트레이는 있으면 좋고, 없어도 창은 그대로 돈다
    import pystray
except Exception:  # pragma: no cover
    pystray = None  # type: ignore[assignment]

APP_NAME = "네이버 호가 수집기"
DEFAULT_URL = "https://naverlandindex-production.up.railway.app"
SETTINGS_FILE = config.DATA_DIR / "crawler_settings.json"
TOKEN_FILE = config.DATA_DIR / "ingest_token.txt"
ICON_PNG = config.BASE_DIR / "web" / "assets" / "icon.png"

# light palette, matching the GTA임장 web app (#E8EDF4 canvas, white cards, blue accent)
BG = "#E8EDF4"
SHELL = "#F4F6FA"
CARD = "#FFFFFF"
SOFT = "#F8FAFC"
BORDER = "#E6EBF2"
BORDER2 = "#DCE3EE"
TEXT = "#111827"
BODY = "#1E293B"
MUTED = "#475569"
DIM = "#64748B"
BLUE = "#2563EB"
BLUE_DARK = "#1D4ED8"
BLUE_SOFT = "#EFF6FF"
CYAN = "#06B6D4"
GREEN = "#059669"
GREEN_SOFT = "#ECFDF5"
AMBER = "#D97706"
AMBER_SOFT = "#FFFBEB"
RED = "#DC2626"
RED_SOFT = "#FEF2F2"
PURPLE = "#7C3AED"
PURPLE_SOFT = "#F5F3FF"

FONT = "Pretendard"
FONT_NUM = "Pretendard"

FRESH_BUCKETS = ("today", "yesterday", "week", "older", "none")
BUCKET_COLORS = {"today": BLUE, "yesterday": CYAN, "week": AMBER, "older": "#F87171", "none": "#CBD5E1"}
BUCKET_NAMES = {"today": "오늘", "yesterday": "어제", "week": "7일 이내", "older": "8일 이상", "none": "미수집"}


def fmt_price(manwon: int | None) -> str:
    if not manwon:
        return "-"
    if manwon >= 10_000:
        v = manwon / 10_000
        if abs(v - round(v)) < 1e-9:
            return f"{int(round(v))}억"
        return f"{v:.2f}".rstrip("0").rstrip(".") + "억"
    return f"{manwon:,}만"


def _read_token() -> str:
    try:
        return TOKEN_FILE.read_text(encoding="utf-8").strip()
    except OSError:
        return ""


def _write_token(token: str) -> None:
    config.DATA_DIR.mkdir(parents=True, exist_ok=True)
    TOKEN_FILE.write_text(token.strip(), encoding="utf-8")


def _load_settings() -> dict[str, Any]:
    out = {"base_url": DEFAULT_URL, "scope": "전체", "custom": "", "bands": ["59", "84"], "push": True}
    try:
        stored = json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
        if isinstance(stored, dict):
            out.update({k: stored[k] for k in out if k in stored})
    except (OSError, ValueError):
        pass
    if not isinstance(out.get("bands"), list):
        out["bands"] = ["59", "84"]
    if out.get("scope") not in ("전체", "앞 20곳", "직접 입력"):
        out["scope"] = "전체"
    if out["scope"] == "직접 입력" and not str(out.get("custom") or "").strip():
        out["scope"] = "전체"
    return out


def _save_settings(settings: dict[str, Any]) -> None:
    config.DATA_DIR.mkdir(parents=True, exist_ok=True)
    SETTINGS_FILE.write_text(json.dumps(settings, ensure_ascii=False, indent=1), encoding="utf-8")


class _Cancelled(Exception):
    pass


class CrawlerWorker(threading.Thread):
    """Background crawl loop; talks to the UI only through the events queue."""

    def __init__(
        self,
        targets: list[dict[str, Any]],
        bands: tuple[str, ...],
        base_url: str,
        token: str,
        push: bool,
        events: queue.Queue,
        stop_event: threading.Event,
    ) -> None:
        super().__init__(daemon=True)
        self.targets, self.bands = targets, bands
        self.base_url, self.token, self.push = base_url, token, push
        self.events, self.stop_event = events, stop_event

    def _sleep(self, seconds: float) -> None:
        if self.stop_event.wait(seconds):
            raise _Cancelled

    def run(self) -> None:
        cli = NaverClient(sleep=self._sleep)
        pending: list[dict[str, Any]] = []
        pushed = ok_complexes = ok_prices = failed = 0
        started = time.monotonic()
        total = len(self.targets)
        consecutive = 0
        aborted = False
        self.events.put(("started", total))
        try:
            for i, c in enumerate(self.targets, 1):
                if self.stop_event.is_set():
                    raise _Cancelled
                no, name = str(c["complex_no"]), c.get("name") or c.get("complex_name") or no
                self.events.put(("current", i, no, name, "수집 중"))
                try:
                    found = cli.offers(no, self.bands)
                except _Cancelled:
                    raise
                except NaverBlocked as e:
                    failed += 1
                    aborted = True
                    self.events.put(("result", i, no, name, None, str(e)))
                    self.events.put(("progress", i, total, 0, failed, ok_prices, pushed))
                    self.events.put(("blocked", f"네이버 차단/제한 감지 — 수집 중단: {e}"))
                    break
                except NaverError as e:
                    failed += 1
                    consecutive += 1
                    self.events.put(("result", i, no, name, None, str(e)))
                    self.events.put(("progress", i, total, 0, failed, ok_prices, pushed))
                    if consecutive >= 5:
                        aborted = True
                        self.events.put(("blocked", f"연속 실패 {consecutive}회 — 수집 중단: {e}"))
                        break
                    continue
                consecutive = 0

                rows = [
                    {
                        "complex_no": no,
                        "name": name,
                        "band": band,
                        "min_price": offer.min_price,
                        "listing_count": offer.listing_count,
                        "observed_on": offer.observed_on,
                    }
                    for band, offer in found.items()
                ]
                pending.extend(rows)
                ok_complexes += 1
                ok_prices += len(rows)
                self.events.put(
                    ("result", i, no, name, {b: (o.min_price, o.listing_count) for b, o in found.items()}, None)
                )
                self.events.put(("progress", i, total, ok_complexes, failed, ok_prices, pushed))

                if self.push and len(pending) >= 20:
                    try:
                        pushed += push_offers(pending, self.base_url, self.token)
                        self.events.put(("pushed", pushed))
                    except Exception as e:
                        self.events.put(("push_error", str(e)))
                    pending = []

            if pending and self.push and not self.stop_event.is_set():
                try:
                    pushed += push_offers(pending, self.base_url, self.token)
                    self.events.put(("pushed", pushed))
                except Exception as e:
                    self.events.put(("push_error", str(e)))
            self.events.put(
                ("finished", {"stopped": aborted or self.stop_event.is_set(), "total": total,
                              "ok_complexes": ok_complexes, "failed": failed, "ok_prices": ok_prices,
                              "pushed": pushed, "seconds": time.monotonic() - started})
            )
        except _Cancelled:
            self.events.put(
                ("finished", {"stopped": True, "total": total, "ok_complexes": ok_complexes,
                              "failed": failed, "ok_prices": ok_prices, "pushed": pushed,
                              "seconds": time.monotonic() - started})
            )
        finally:
            cli.close()


class CrawlerApp(ctk.CTk):
    def __init__(self, no_tray: bool = False) -> None:
        super().__init__()
        self.no_tray = no_tray or pystray is None
        self.settings = _load_settings()
        self.events: queue.Queue = queue.Queue()
        self.stop_event = threading.Event()
        self.worker: CrawlerWorker | None = None
        self.tray: Any = None
        self.quitting = False
        self.total = 0
        self.done = 0
        self.ok_complexes = 0
        self.failed = 0
        self.ok_prices = 0
        self.pushed = 0
        self.started_at: float | None = None
        self._current_base = ""
        self._img_icon: Any = None
        self._img_logo: Any = None
        self._tree_items: dict[str, str] = {}
        self._rows: dict[str, tuple[str, str]] = {}
        self.fresh: dict[str, Any] | None = None
        self._fresh_map: dict[str, dict[str, Any]] = {}
        self._refreshing = False
        self._last_fresh_call = 0.0
        self.legend_labels: dict[str, ctk.CTkLabel] = {}

        self.title(APP_NAME)
        sw, sh = self.winfo_screenwidth(), self.winfo_screenheight()
        w, h = min(1280, sw - 40), min(1005, sh - 72)
        x, y = (sw - w) // 2, max(2, (sh - h - 52) // 2)
        self.geometry(f"{w}x{h}+{x}+{y}")
        self.minsize(1040, 720)
        self.configure(fg_color=BG)
        self._set_icon()
        self._set_style()

        self._build()
        self.protocol("WM_DELETE_WINDOW", self._on_close)
        self._poll_events()
        self._tick_clock()
        self.after(60000, self._auto_refresh)

        if not self.no_tray:
            self._start_tray()
        self._preview()
        self._draw_charts()
        self._log("준비 완료. 범위와 평형을 고른 뒤 [수집 시작]을 누르세요.")
        if not _read_token():
            self._log("수집 토큰이 없습니다. 오른쪽 위 [설정]에서 Railway 토큰을 넣어 주세요.")
        self.refresh_freshness(initial=True)
        self.after(120, self._bring_front)

    def _bring_front(self) -> None:
        try:
            self.deiconify()
            self.lift()
            self.attributes("-topmost", True)
            self.after(180, lambda: self.attributes("-topmost", False))
            self.focus_force()
        except Exception:
            pass

    # ── window/tray plumbing ────────────────────────────────────────────────

    def _set_icon(self) -> None:
        try:
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("NaverLand.Crawler.1")
        except Exception:
            pass
        try:
            img = Image.open(ICON_PNG).convert("RGBA")
            self._img_icon = ImageTk.PhotoImage(img.resize((64, 64), Image.LANCZOS))
            self.iconphoto(True, self._img_icon)
            ico = config.DATA_DIR / "naver_crawler.ico"
            config.DATA_DIR.mkdir(parents=True, exist_ok=True)
            img.save(ico, sizes=[(64, 64), (32, 32), (16, 16)])
            self.iconbitmap(str(ico))
        except Exception:
            pass

    def _set_style(self) -> None:
        style = ttk.Style(self)
        try:
            style.theme_use("clam")
        except tk.TclError:
            pass
        style.configure(
            "Crawler.Treeview",
            background=CARD, fieldbackground=CARD, foreground=TEXT,
            rowheight=29, borderwidth=0, relief="flat", font=(FONT, 10),
        )
        style.map("Crawler.Treeview", background=[("selected", "#DBEAFE")], foreground=[("selected", TEXT)])
        style.configure(
            "Crawler.Treeview.Heading",
            background=SOFT, foreground=TEXT, borderwidth=0, relief="flat",
            font=(FONT, 10, "bold"), padding=(6, 8),
        )
        style.map("Crawler.Treeview.Heading", background=[("active", "#EEF2F7")])
        style.configure(
            "Crawler.Vertical.TScrollbar",
            background="#CBD5E1", troughcolor=CARD, bordercolor=CARD, arrowcolor=MUTED, borderwidth=0,
        )
        style.map("Crawler.Vertical.TScrollbar", background=[("active", "#94A3B8")])

    def _tray_image(self) -> Image.Image:
        try:
            img = Image.open(ICON_PNG).convert("RGBA")
            return img.resize((64, 64), Image.LANCZOS)
        except Exception:
            img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
            d = ImageDraw.Draw(img)
            d.rounded_rectangle((2, 2, 62, 62), radius=14, fill=BLUE)
            d.text((22, 16), "N", fill="white")
            return img

    def _start_tray(self) -> None:
        menu = pystray.Menu(
            pystray.MenuItem("열기", lambda *_: self.events.put(("tray_action", "show")), default=True),
            pystray.MenuItem("수집 시작", lambda *_: self.events.put(("tray_action", "start"))),
            pystray.MenuItem("종료", lambda *_: self.events.put(("tray_action", "quit"))),
        )
        self.tray = pystray.Icon("naverland_crawler", self._tray_image(), APP_NAME, menu)
        threading.Thread(target=self.tray.run, daemon=True).start()

    def _show_window(self) -> None:
        self.deiconify()
        self.lift()
        self.focus_force()

    def _on_close(self) -> None:
        if self.no_tray or self.quitting:
            self._quit()
            return
        self.withdraw()
        self._log("창을 숨기고 트레이에서 계속 실행 중입니다.")
        try:
            self.tray.notify(APP_NAME, "작업 표시줄 트레이에서 계속 실행 중입니다.")
        except Exception:
            pass

    def _quit(self) -> None:
        if self.quitting:
            return
        self.quitting = True
        self.stop_event.set()
        if self.worker and self.worker.is_alive():
            self.worker.join(timeout=2.0)
        if self.tray:
            try:
                self.tray.stop()
            except Exception:
                pass
        self.destroy()

    # ── layout ──────────────────────────────────────────────────────────────

    def _card(self, parent, **kw) -> ctk.CTkFrame:
        opts = dict(fg_color=CARD, corner_radius=16, border_width=1, border_color=BORDER)
        opts.update(kw)
        return ctk.CTkFrame(parent, **opts)

    def _build(self) -> None:
        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(5, weight=1)
        pad = 18

        self._build_header(pad)
        self._build_freshness(pad)
        self._build_charts(pad)
        self._build_controls(pad)
        self._build_progress(pad)

        # body: table + log
        body = ctk.CTkFrame(self, fg_color="transparent")
        body.grid(row=5, column=0, sticky="nsew", padx=pad, pady=(0, 14))
        body.grid_columnconfigure(0, weight=1)
        body.grid_rowconfigure(0, weight=1)

        table_card = self._card(body)
        table_card.grid(row=0, column=0, sticky="nsew")
        table_card.grid_columnconfigure(0, weight=1)
        table_card.grid_rowconfigure(1, weight=1)
        t_head = ctk.CTkFrame(table_card, fg_color="transparent")
        t_head.grid(row=0, column=0, sticky="ew", padx=16, pady=(12, 4))
        t_head.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(t_head, text="단지별 현황", font=ctk.CTkFont(FONT, 13, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w"
        )
        self.table_summary = ctk.CTkLabel(
            t_head, text="", font=ctk.CTkFont(FONT, 10), text_color=MUTED, anchor="e"
        )
        self.table_summary.grid(row=0, column=1, sticky="e")

        tree_wrap = tk.Frame(table_card, bg=CARD)
        tree_wrap.grid(row=1, column=0, sticky="nsew", padx=10, pady=(0, 8))
        tree_wrap.grid_columnconfigure(0, weight=1)
        tree_wrap.grid_rowconfigure(0, weight=1)
        cols = ("no", "district", "hh", "price59", "cnt59", "price84", "cnt84", "fresh", "state")
        self.tree = ttk.Treeview(tree_wrap, columns=cols, style="Crawler.Treeview", show="tree headings", height=7)
        self.tree.heading("#0", text="단지", anchor="w")
        self.tree.column("#0", width=280, minwidth=180, stretch=False, anchor="w")
        headings = {
            "no": ("단지번호", 86, "center", False),
            "district": ("지역", 92, "center", False),
            "hh": ("세대수", 76, "center", False),
            "price59": ("59㎡ 최저가", 110, "center", True),
            "cnt59": ("건수", 52, "center", False),
            "price84": ("84㎡ 최저가", 110, "center", True),
            "cnt84": ("건수", 52, "center", False),
            "fresh": ("최신화 시간", 104, "center", False),
            "state": ("상태", 82, "center", False),
        }
        for key, (label, width, anchor, stretch) in headings.items():
            self.tree.heading(key, text=label, anchor=anchor)
            self.tree.column(key, width=width, minwidth=45, stretch=stretch, anchor=anchor)
        sb = ttk.Scrollbar(tree_wrap, orient="vertical", command=self.tree.yview, style="Crawler.Vertical.TScrollbar")
        self.tree.configure(yscrollcommand=sb.set)
        self.tree.grid(row=0, column=0, sticky="nsew")
        sb.grid(row=0, column=1, sticky="ns")
        self.tree.tag_configure("fresh", foreground=GREEN)
        self.tree.tag_configure("recent", foreground=BLUE_DARK)
        self.tree.tag_configure("week", foreground=AMBER)
        self.tree.tag_configure("stale", foreground=RED)
        self.tree.tag_configure("none", foreground=DIM)
        self.tree.tag_configure("wait", foreground=DIM)
        self.tree.tag_configure("run", foreground=BLUE)
        self.tree.tag_configure("done", foreground=GREEN)
        self.tree.tag_configure("empty", foreground=MUTED)
        self.tree.tag_configure("fail", foreground=RED)

        log_card = self._card(body)
        log_card.grid(row=1, column=0, sticky="ew", pady=(10, 0))
        log_card.grid_columnconfigure(0, weight=1)
        l_head = ctk.CTkFrame(log_card, fg_color="transparent")
        l_head.grid(row=0, column=0, sticky="ew", padx=16, pady=(8, 2))
        l_head.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(l_head, text="실시간 로그", font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w"
        )
        self.footer_lbl = ctk.CTkLabel(l_head, text="", font=ctk.CTkFont(FONT, 10), text_color=MUTED, anchor="e")
        self.footer_lbl.grid(row=0, column=1, sticky="e")
        self.log_box = ctk.CTkTextbox(log_card, height=48, corner_radius=10, fg_color=SOFT, border_width=1,
                                      border_color=BORDER, text_color=BODY, font=ctk.CTkFont(FONT, 10),
                                      wrap="word")
        self.log_box.grid(row=1, column=0, sticky="ew", padx=10, pady=(0, 8))
        self.log_box.configure(state="disabled")
        self._update_footer()

    def _build_header(self, pad: int) -> None:
        head = self._card(self)
        head.grid(row=0, column=0, sticky="ew", padx=pad, pady=(pad, 10))
        head.grid_columnconfigure(1, weight=1)
        try:
            logo = ctk.CTkImage(light_image=Image.open(ICON_PNG), dark_image=Image.open(ICON_PNG), size=(38, 38))
            ctk.CTkLabel(head, image=logo, text="").grid(row=0, column=0, rowspan=2, padx=(16, 12), pady=12)
            self._img_logo = logo
        except Exception:
            pass
        ctk.CTkLabel(head, text=APP_NAME, font=ctk.CTkFont(FONT, 20, "bold"), text_color=TEXT, anchor="w").grid(
            row=0, column=1, sticky="sw", pady=(10, 0)
        )
        ctk.CTkLabel(
            head, text="fin.land.naver.com 호가 수집  →  Railway 실시간 전송  ·  전체 단지 최신화 대시보드",
            font=ctk.CTkFont(FONT, 11), text_color=MUTED, anchor="w",
        ).grid(row=1, column=1, sticky="nw", pady=(0, 10))

        self.status_pill = ctk.CTkLabel(
            head, text="●  대기 중", font=ctk.CTkFont(FONT, 12, "bold"),
            text_color=GREEN, fg_color=GREEN_SOFT, corner_radius=15, padx=14, pady=6,
        )
        self.status_pill.grid(row=0, column=2, rowspan=2, sticky="e", padx=(10, 12))

        ghost = dict(width=84, height=34, corner_radius=10, fg_color=CARD, hover_color=SOFT,
                     border_width=1, border_color=BORDER2, text_color=BODY, font=ctk.CTkFont(FONT, 12))
        ctk.CTkButton(head, text="새로고침", command=self._manual_refresh, **ghost).grid(
            row=0, column=3, rowspan=2, sticky="e", padx=(0, 8)
        )
        ctk.CTkButton(head, text="설정", command=self._open_settings, **ghost).grid(
            row=0, column=4, rowspan=2, sticky="e", padx=(0, 16)
        )

    def _build_freshness(self, pad: int) -> None:
        card = self._card(self)
        card.grid(row=1, column=0, sticky="ew", padx=pad, pady=(0, 10))
        card.grid_columnconfigure(0, weight=1)

        top = ctk.CTkFrame(card, fg_color="transparent")
        top.grid(row=0, column=0, sticky="ew", padx=18, pady=(10, 0))
        top.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(top, text="전체 단지 최신화 현황", font=ctk.CTkFont(FONT, 14, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w"
        )
        stamp = ctk.CTkFrame(top, fg_color="transparent")
        stamp.grid(row=0, column=1, sticky="e")
        badge = ctk.CTkFrame(stamp, fg_color=BLUE_SOFT, corner_radius=12, border_width=1, border_color="#BFDBFE")
        badge.grid(row=0, column=0, sticky="e")
        self.last_sync_lbl = ctk.CTkLabel(
            badge, text="●  마지막 반영 불러오는 중...", font=ctk.CTkFont(FONT, 12, "bold"),
            text_color=BLUE, anchor="e", padx=12, pady=5,
        )
        self.last_sync_lbl.grid(row=0, column=0)
        self.last_seen_lbl = ctk.CTkLabel(stamp, text="", font=ctk.CTkFont(FONT, 10), text_color=MUTED, anchor="e")
        self.last_seen_lbl.grid(row=0, column=1, sticky="e", padx=(8, 0))

        body = ctk.CTkFrame(card, fg_color="transparent")
        body.grid(row=1, column=0, sticky="ew", padx=18, pady=(6, 10))
        body.grid_columnconfigure(1, weight=1)

        # donut
        self.donut = tk.Canvas(body, width=144, height=144, bg=CARD, highlightthickness=0)
        self.donut.grid(row=0, column=0, rowspan=2, padx=(0, 20))
        self._draw_donut({})

        # middle: big numbers + stacked bar + legend
        mid = ctk.CTkFrame(body, fg_color="transparent")
        mid.grid(row=0, column=1, rowspan=2, sticky="ew", padx=(0, 18))
        mid.grid_columnconfigure(0, weight=1)
        row1 = ctk.CTkFrame(mid, fg_color="transparent")
        row1.grid(row=0, column=0, sticky="ew")
        row1.grid_columnconfigure(0, weight=1)
        self.fresh_big = ctk.CTkLabel(row1, text="— / —", font=ctk.CTkFont(FONT_NUM, 22, "bold"),
                                      text_color=TEXT, anchor="w")
        self.fresh_big.grid(row=0, column=0, sticky="w")
        ctk.CTkLabel(row1, text="오늘 기준 최신화 단지", font=ctk.CTkFont(FONT, 11), text_color=MUTED).grid(
            row=0, column=1, sticky="w", padx=(8, 0), pady=(9, 0)
        )
        self.region_lbl = ctk.CTkLabel(mid, text="서울 —  ·  경기 —", font=ctk.CTkFont(FONT, 11, "bold"),
                                       text_color=MUTED, anchor="w")
        self.region_lbl.grid(row=1, column=0, sticky="w", pady=(0, 8))

        self.stack_bar = tk.Canvas(mid, height=18, bg=CARD, highlightthickness=0)
        self.stack_bar.grid(row=2, column=0, sticky="ew")
        self.stack_bar.bind("<Configure>", lambda _e: self._draw_stack_bar())
        legend = ctk.CTkFrame(mid, fg_color="transparent")
        legend.grid(row=3, column=0, sticky="w", pady=(9, 0))
        for i, key in enumerate(FRESH_BUCKETS):
            dot = ctk.CTkFrame(legend, width=9, height=9, corner_radius=5, fg_color=BUCKET_COLORS[key])
            dot.grid(row=0, column=i * 2, padx=(0 if i == 0 else 12, 4))
            lbl = ctk.CTkLabel(legend, text=f"{BUCKET_NAMES[key]} —", font=ctk.CTkFont(FONT, 10, "bold"), text_color=BODY)
            lbl.grid(row=0, column=i * 2 + 1, sticky="w")
            self.legend_labels[key] = lbl

        # right: 2x2 mini cards
        right = ctk.CTkFrame(body, fg_color="transparent")
        right.grid(row=0, column=2, rowspan=2, sticky="e")
        for i in range(2):
            right.grid_columnconfigure(i, weight=1, uniform="mini")
        self.mini: dict[str, dict[str, Any]] = {}
        specs = [
            ("59", "59㎡ 오늘 최신화", BLUE),
            ("84", "84㎡ 오늘 최신화", PURPLE),
            ("older", "8일 이상 오래됨", AMBER),
            ("none", "아직 미수집", RED),
        ]
        for idx, (key, title, color) in enumerate(specs):
            mini = ctk.CTkFrame(right, fg_color=SOFT, corner_radius=12, border_width=1, border_color=BORDER,
                                width=148, height=64)
            mini.grid(row=idx // 2, column=idx % 2, padx=(0 if idx % 2 == 0 else 8, 0),
                      pady=(0 if idx < 2 else 6, 0))
            mini.grid_propagate(False)
            bar = ctk.CTkFrame(mini, width=3, height=34, corner_radius=2, fg_color=color)
            bar.grid(row=0, column=0, rowspan=3, padx=(10, 8), pady=9, sticky="ns")
            ctk.CTkLabel(mini, text=title, font=ctk.CTkFont(FONT, 9), text_color=MUTED, anchor="w").grid(
                row=0, column=1, sticky="w", padx=(0, 8), pady=(6, 0)
            )
            val = ctk.CTkLabel(mini, text="—", font=ctk.CTkFont(FONT_NUM, 15, "bold"), text_color=TEXT, anchor="w")
            val.grid(row=1, column=1, sticky="w")
            sub = ctk.CTkLabel(mini, text="", font=ctk.CTkFont(FONT, 9), text_color=MUTED, anchor="w")
            sub.grid(row=2, column=1, sticky="w", padx=(0, 8), pady=(0, 5))
            self.mini[key] = {"value": val, "sub": sub}

    def _build_charts(self, pad: int) -> None:
        row = ctk.CTkFrame(self, fg_color="transparent")
        row.grid(row=2, column=0, sticky="ew", padx=pad, pady=(0, 10))
        for i in range(3):
            row.grid_columnconfigure(i, weight=1, uniform="chart")

        # 1) price distribution
        c1 = self._card(row)
        c1.grid(row=0, column=0, sticky="nsew", padx=(0, 10))
        c1.grid_columnconfigure(0, weight=1)
        h1 = ctk.CTkFrame(c1, fg_color="transparent")
        h1.grid(row=0, column=0, sticky="ew", padx=14, pady=(9, 0))
        h1.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(h1, text="가격대 분포", font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w"
        )
        lg = ctk.CTkFrame(h1, fg_color="transparent")
        lg.grid(row=0, column=1, sticky="e")
        for i, (name, color) in enumerate((("59㎡", BLUE), ("84㎡", PURPLE))):
            ctk.CTkFrame(lg, width=8, height=8, corner_radius=4, fg_color=color).grid(
                row=0, column=i * 2, padx=(0 if i == 0 else 10, 4)
            )
            ctk.CTkLabel(lg, text=name, font=ctk.CTkFont(FONT, 10), text_color=BODY).grid(row=0, column=i * 2 + 1)
        self.chart_price = tk.Canvas(c1, height=94, bg=CARD, highlightthickness=0)
        self.chart_price.grid(row=1, column=0, sticky="ew", padx=8, pady=(2, 8))
        self.chart_price.bind("<Configure>", lambda _e: self._draw_price_chart())

        # 2) district freshness
        c2 = self._card(row)
        c2.grid(row=0, column=1, sticky="nsew", padx=(0, 10))
        c2.grid_columnconfigure(0, weight=1)
        h2 = ctk.CTkFrame(c2, fg_color="transparent")
        h2.grid(row=0, column=0, sticky="ew", padx=14, pady=(9, 0))
        h2.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(h2, text="지역별 최신화", font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w"
        )
        self.district_cap = ctk.CTkLabel(h2, text="상위 5개 지역", font=ctk.CTkFont(FONT, 10), text_color=MUTED)
        self.district_cap.grid(row=0, column=1, sticky="e")
        self.chart_district = tk.Canvas(c2, height=94, bg=CARD, highlightthickness=0)
        self.chart_district.grid(row=1, column=0, sticky="ew", padx=8, pady=(2, 8))
        self.chart_district.bind("<Configure>", lambda _e: self._draw_district_chart())

        # 3) 7-day trend
        c3 = self._card(row)
        c3.grid(row=0, column=2, sticky="nsew")
        c3.grid_columnconfigure(0, weight=1)
        h3 = ctk.CTkFrame(c3, fg_color="transparent")
        h3.grid(row=0, column=0, sticky="ew", padx=14, pady=(9, 0))
        h3.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(h3, text="최근 7일 최신화 추이", font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w"
        )
        self.trend_cap = ctk.CTkLabel(h3, text="", font=ctk.CTkFont(FONT, 10), text_color=MUTED)
        self.trend_cap.grid(row=0, column=1, sticky="e")
        self.chart_trend = tk.Canvas(c3, height=94, bg=CARD, highlightthickness=0)
        self.chart_trend.grid(row=1, column=0, sticky="ew", padx=8, pady=(2, 8))
        self.chart_trend.bind("<Configure>", lambda _e: self._draw_trend_chart())

    def _build_controls(self, pad: int) -> None:
        ctl = self._card(self)
        ctl.grid(row=3, column=0, sticky="ew", padx=pad, pady=(0, 10))
        ctl.grid_columnconfigure(4, weight=1)

        ctk.CTkLabel(ctl, text="범위", font=ctk.CTkFont(FONT, 11, "bold"), text_color=MUTED).grid(
            row=0, column=0, padx=(16, 8), pady=12, sticky="w"
        )
        self.scope_var = tk.StringVar(value=self.settings.get("scope", "전체"))
        self.scope = ctk.CTkSegmentedButton(
            ctl, values=["전체", "앞 20곳", "직접 입력"], variable=self.scope_var,
            command=lambda _v: self._scope_changed(), height=34, corner_radius=9,
            selected_color=BLUE, selected_hover_color=BLUE_DARK, unselected_color=SOFT,
            unselected_hover_color="#EEF2F7", text_color=TEXT, font=ctk.CTkFont(FONT, 12),
        )
        self.scope.grid(row=0, column=1, padx=(0, 14), pady=10, sticky="w")

        self.custom_entry = ctk.CTkEntry(
            ctl, width=180, height=34, corner_radius=9, fg_color=CARD, border_color=BORDER2,
            placeholder_text="단지번호 (예: 111515, 22675)", font=ctk.CTkFont(FONT, 11), text_color=TEXT,
        )
        self.custom_entry.grid(row=0, column=2, padx=(0, 12), pady=10, sticky="w")
        if self.scope_var.get() == "직접 입력":
            self.custom_entry.insert(0, str(self.settings.get("custom") or ""))
        else:
            self.custom_entry.grid_remove()

        self.cb59 = ctk.CTkCheckBox(ctl, text="59㎡", command=self._save_ui_settings, checkbox_width=20, checkbox_height=20,
                                    corner_radius=6, border_width=2, border_color="#94A3B8", fg_color=BLUE,
                                    hover_color=BLUE_DARK, text_color=BODY, font=ctk.CTkFont(FONT, 12))
        self.cb59.grid(row=0, column=3, padx=(0, 6), pady=10)
        self.cb84 = ctk.CTkCheckBox(ctl, text="84㎡", command=self._save_ui_settings, checkbox_width=20, checkbox_height=20,
                                    corner_radius=6, border_width=2, border_color="#94A3B8", fg_color=BLUE,
                                    hover_color=BLUE_DARK, text_color=BODY, font=ctk.CTkFont(FONT, 12))
        self.cb84.grid(row=0, column=4, padx=(0, 10), pady=10, sticky="w")
        bands = self.settings.get("bands", ["59", "84"])
        if "59" in bands:
            self.cb59.select()
        if "84" in bands:
            self.cb84.select()

        self.push_var = tk.BooleanVar(value=bool(self.settings.get("push", True)))
        self.push_switch = ctk.CTkSwitch(ctl, text="Railway 전송", variable=self.push_var, command=self._save_ui_settings,
                                         progress_color=BLUE, button_color=CARD, fg_color="#CBD5E1", text_color=BODY,
                                         font=ctk.CTkFont(FONT, 12))
        self.push_switch.grid(row=0, column=5, padx=(0, 14), pady=10)
        if self.push_var.get():
            self.push_switch.select()

        self.stop_btn = ctk.CTkButton(
            ctl, text="■  중지", width=92, height=36, corner_radius=10, fg_color=RED_SOFT, hover_color="#FEE2E2",
            border_width=1, border_color="#FECACA", text_color=RED, font=ctk.CTkFont(FONT, 12, "bold"),
            command=self.stop_crawl, state="disabled",
        )
        self.stop_btn.grid(row=0, column=6, padx=(0, 8), pady=10)
        self.start_btn = ctk.CTkButton(
            ctl, text="▶  수집 시작", width=128, height=36, corner_radius=10, fg_color=BLUE, hover_color=BLUE_DARK,
            text_color="#FFFFFF", font=ctk.CTkFont(FONT, 13, "bold"), command=self.start_crawl,
        )
        self.start_btn.grid(row=0, column=7, padx=(0, 16), pady=10)

    def _build_progress(self, pad: int) -> None:
        prog = self._card(self)
        prog.grid(row=4, column=0, sticky="ew", padx=pad, pady=(0, 10))
        prog.grid_columnconfigure(0, weight=1)
        self.progress_msg = ctk.CTkLabel(
            prog, text="대기 중 — 수집을 시작하면 진행 상황이 여기에 표시됩니다.",
            font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT, anchor="w",
        )
        self.progress_msg.grid(row=0, column=0, sticky="w", padx=16, pady=(10, 4))
        self.progress_pct = ctk.CTkLabel(prog, text="0%", font=ctk.CTkFont(FONT_NUM, 12, "bold"),
                                         text_color=BLUE, anchor="e")
        self.progress_pct.grid(row=0, column=2, sticky="e", padx=(8, 16), pady=(10, 4))
        self.crawl_stats_lbl = ctk.CTkLabel(prog, text="", font=ctk.CTkFont(FONT, 10), text_color=MUTED, anchor="e")
        self.crawl_stats_lbl.grid(row=0, column=1, sticky="e", padx=(8, 0), pady=(10, 4))
        self.progress_bar = ctk.CTkProgressBar(prog, height=10, corner_radius=5, fg_color="#E2E8F0",
                                               progress_color=BLUE)
        self.progress_bar.grid(row=1, column=0, columnspan=3, sticky="ew", padx=16, pady=(0, 6))
        self.progress_bar.set(0)
        self.current_lbl = ctk.CTkLabel(prog, text="", font=ctk.CTkFont(FONT, 10), text_color=MUTED, anchor="w")
        self.current_lbl.grid(row=2, column=0, columnspan=3, sticky="w", padx=16, pady=(0, 9))

    # ── dashboard drawing / freshness data ──────────────────────────────────

    def _draw_donut(self, data: dict[str, Any]) -> None:
        c = self.donut
        c.delete("all")
        overall = data.get("overall") or {}
        total = int(data.get("total") or 0)
        box = (13, 13, 131, 131)
        width = 15
        c.create_oval(*box, outline="#E2E8F0", width=width)
        if total:
            active = [(k, int(overall.get(k) or 0)) for k in FRESH_BUCKETS if int(overall.get(k) or 0) > 0]
            if len(active) == 1:
                c.create_oval(*box, outline=BUCKET_COLORS[active[0][0]], width=width)
            else:
                start = 90.0
                for key, n in active:
                    extent = -360.0 * n / total
                    c.create_arc(*box, start=start, extent=extent, style="arc", width=width,
                                 outline=BUCKET_COLORS[key])
                    start += extent
        pct = float(overall.get("pct_today") or 0)
        c.create_text(72, 58, text=f"{pct:.0f}%", fill=TEXT, font=(FONT_NUM, 22, "bold"))
        c.create_text(72, 82, text="오늘 최신화", fill=MUTED, font=(FONT, 9))
        today_n = int(overall.get("today") or 0)
        c.create_text(72, 102, text=f"{today_n:,} / {total:,} 단지", fill=DIM, font=(FONT, 8))

    def _draw_stack_bar(self) -> None:
        c = self.stack_bar
        c.delete("all")
        data = self.fresh or {}
        overall = data.get("overall") or {}
        total = int(data.get("total") or 0)
        w = max(c.winfo_width(), 200)
        h = 18
        if not total:
            c.create_rectangle(0, 0, w, h, fill="#E2E8F0", outline="")
            return
        x = 0.0
        for key in FRESH_BUCKETS:
            n = int(overall.get(key) or 0)
            if not n:
                continue
            seg = w * n / total
            c.create_rectangle(x, 0, x + seg + 0.5, h, fill=BUCKET_COLORS[key], outline="")
            x += seg

    def _draw_charts(self) -> None:
        self._draw_price_chart()
        self._draw_district_chart()
        self._draw_trend_chart()

    def _draw_price_chart(self) -> None:
        c = self.chart_price
        c.delete("all")
        w, h = max(c.winfo_width(), 300), 94
        if not self.fresh:
            c.create_text(w // 2, h // 2, text="불러오는 중...", fill=MUTED, font=(FONT, 10))
            return
        pb = (self.fresh or {}).get("price_bands") or {}
        labels = pb.get("labels") or []
        a59, a84 = pb.get("59") or [], pb.get("84") or []
        if not labels:
            c.create_text(w // 2, h // 2, text="가격 데이터 없음", fill=MUTED, font=(FONT, 10))
            return
        left, right, top = 58, 58, 1
        row_h = (h - top - 2) / len(labels)
        bar_max = max(w - left - right, 40)
        max_v = max(list(a59) + list(a84) + [1])
        for i, label in enumerate(labels):
            y = top + i * row_h + row_h / 2
            c.create_text(0, y, text=label, anchor="w", fill=BODY, font=(FONT, 9))
            v59 = int(a59[i]) if i < len(a59) else 0
            v84 = int(a84[i]) if i < len(a84) else 0
            if v59:
                c.create_rectangle(left, y - 4.3, left + max(2.0, bar_max * v59 / max_v), y - 0.7,
                                   fill=BLUE, outline="")
            if v84:
                c.create_rectangle(left, y + 0.7, left + max(2.0, bar_max * v84 / max_v), y + 4.3,
                                   fill=PURPLE, outline="")
            c.create_text(w - 2, y, text=f"{v59} · {v84}", anchor="e", fill=BODY, font=(FONT, 8, "bold"))

    def _draw_district_chart(self) -> None:
        c = self.chart_district
        c.delete("all")
        w, h = max(c.winfo_width(), 300), 94
        if not self.fresh:
            c.create_text(w // 2, h // 2, text="불러오는 중...", fill=MUTED, font=(FONT, 10))
            return
        districts = ((self.fresh or {}).get("districts") or [])[:5]
        if not districts:
            c.create_text(w // 2, h // 2, text="지역 데이터 없음", fill=MUTED, font=(FONT, 10))
            return
        top = 2
        row_h = min(18.0, (h - top - 4) / max(len(districts), 1))
        label_w = 68
        right_w = 96
        bar_x = label_w
        bar_max = max(w - label_w - right_w - 4, 40)
        for i, r in enumerate(districts):
            y = top + i * row_h + row_h / 2
            name = str(r.get("district") or "")
            if len(name) > 5:
                name = name[:5]
            c.create_text(0, y, text=name, anchor="w", fill=TEXT, font=(FONT, 9, "bold"))
            total, today = int(r.get("total") or 0), int(r.get("today") or 0)
            pct = today / total if total else 0.0
            c.create_rectangle(bar_x, y - 3.5, bar_x + bar_max, y + 3.5, fill="#E2E8F0", outline="")
            if today:
                fill = GREEN if pct >= 0.9 else BLUE if pct >= 0.5 else AMBER
                c.create_rectangle(bar_x, y - 3.5, bar_x + max(3.0, bar_max * pct), y + 3.5,
                                   fill=fill, outline="")
            c.create_text(w - 2, y, text=f"{today}/{total}  {pct * 100:.0f}%", anchor="e",
                          fill=BODY, font=(FONT, 9))
        self.district_cap.configure(text=f"상위 {len(districts)}개 지역 · 오늘/전체")

    def _draw_trend_chart(self) -> None:
        c = self.chart_trend
        c.delete("all")
        w, h = max(c.winfo_width(), 300), 94
        if not self.fresh:
            c.create_text(w // 2, h // 2, text="불러오는 중...", fill=MUTED, font=(FONT, 10))
            return
        daily = (self.fresh or {}).get("daily") or []
        if not daily:
            c.create_text(w // 2, h // 2, text="추이 데이터 없음", fill=MUTED, font=(FONT, 10))
            return
        top, bottom = 16, 22
        plot_h = h - top - bottom
        left, right = 10, 10
        slot = (w - left - right) / len(daily)
        bar_w = max(10.0, min(27.0, slot * 0.56))
        max_v = max([int(d.get("complexes") or 0) for d in daily] + [1])
        base_y = top + plot_h
        c.create_line(left, base_y, w - right, base_y, fill="#CBD5E1")
        for i, d in enumerate(daily):
            cx = left + slot * (i + 0.5)
            val = int(d.get("complexes") or 0)
            bh = plot_h * val / max_v
            color = BLUE if i == len(daily) - 1 else "#93C5FD"
            if val:
                c.create_rectangle(cx - bar_w / 2, base_y - bh, cx + bar_w / 2, base_y, fill=color, outline="")
                c.create_text(cx, base_y - bh - 7, text=str(val), fill=BODY, font=(FONT, 8, "bold"))
            c.create_text(cx, h - 9, text=str(d.get("label") or "")[5:], fill=BODY,
                          font=(FONT, 9, "bold" if i == len(daily) - 1 else "normal"))
        self.trend_cap.configure(text=f"오늘 {int(daily[-1].get('complexes') or 0):,}곳")

    def refresh_freshness(self, *, initial: bool = False, quiet: bool = False) -> None:
        if self._refreshing:
            return
        self._refreshing = True
        self._last_fresh_call = time.monotonic()
        base = self.settings.get("base_url", DEFAULT_URL).rstrip("/")

        def go() -> None:
            try:
                r = httpx.get(base + "/api/offers/freshness", timeout=15)
                r.raise_for_status()
                self.events.put(("freshness", r.json(), quiet))
            except Exception as e:
                self.events.put(("freshness_error", f"{type(e).__name__}: {e}", quiet, initial))
            finally:
                self._refreshing = False

        threading.Thread(target=go, daemon=True).start()

    def _manual_refresh(self) -> None:
        self._log("Railway 최신화 현황을 새로고침합니다.")
        self.last_sync_lbl.configure(text="●  Railway 불러오는 중...")
        self.refresh_freshness()

    def _apply_freshness(self, data: dict[str, Any], quiet: bool = False) -> None:
        self.fresh = data
        self._fresh_map = {str(c["complex_no"]): c for c in data.get("complexes") or []}
        overall = data.get("overall") or {}
        total = int(data.get("total") or 0)
        bands = data.get("bands") or {}

        self._draw_donut(data)
        self._draw_stack_bar()
        self._draw_charts()
        today_n = int(overall.get("today") or 0)
        self.fresh_big.configure(text=f"{today_n:,} / {total:,} 단지")
        for key in FRESH_BUCKETS:
            self.legend_labels[key].configure(text=f"{BUCKET_NAMES[key]} {int(overall.get(key) or 0):,}")

        regions = data.get("regions") or {}
        seoul = regions.get("seoul") or {"today": 0, "total": 0}
        gyeonggi = regions.get("gyeonggi") or {"today": 0, "total": 0}
        self.region_lbl.configure(
            text=f"서울 {int(seoul.get('today') or 0):,} / {int(seoul.get('total') or 0):,}  ·  "
                 f"경기 {int(gyeonggi.get('today') or 0):,} / {int(gyeonggi.get('total') or 0):,}"
        )

        for b, color in (("59", BLUE), ("84", PURPLE)):
            bd = bands.get(b) or {}
            n = int(bd.get("today") or 0)
            pct = float(bd.get("pct_today") or 0)
            self.mini[b]["value"].configure(text=f"{n:,} / {total:,}")
            self.mini[b]["sub"].configure(text=f"{pct:.0f}% · 미수집 {int(bd.get('none') or 0):,}")
        older = int(overall.get("older") or 0)
        self.mini["older"]["value"].configure(text=f"{older:,} 단지")
        self.mini["older"]["sub"].configure(text=f"7일 이내 {int(overall.get('week') or 0):,}곳")
        none = int(overall.get("none") or 0)
        self.mini["none"]["value"].configure(text=f"{none:,} 단지")
        self.mini["none"]["sub"].configure(text=f"전체의 {none / total * 100:.0f}%" if total else "")

        last = data.get("last_ingest_at")
        if last:
            try:
                when = datetime.fromisoformat(str(last))
                last_txt = f"마지막 반영 {when.strftime('%m/%d %H:%M')}"
            except ValueError:
                last_txt = f"마지막 반영 {str(last)[:16]}"
        else:
            last_txt = "아직 전송된 호가 없음"
        self.last_sync_lbl.configure(text=f"●  {last_txt}")
        self.last_seen_lbl.configure(text=f"조회 {datetime.now().strftime('%H:%M:%S')}")
        self._apply_freshness_to_tree()
        if not quiet:
            self._log(
                f"최신화 현황 — 오늘 {today_n:,} / {total:,} 단지 ({float(overall.get('pct_today') or 0):.1f}%) · "
                f"서울 {int(seoul.get('today') or 0):,}/{int(seoul.get('total') or 0):,} · "
                f"경기 {int(gyeonggi.get('today') or 0):,}/{int(gyeonggi.get('total') or 0):,}"
            )

    def _apply_freshness_to_tree(self) -> None:
        if not self._fresh_map:
            return
        running = bool(self.worker and self.worker.is_alive())
        for no, iid in self._tree_items.items():
            if not self.tree.exists(iid):
                continue
            vals = list(self.tree.item(iid, "values"))
            if len(vals) < 9:
                continue
            state = vals[8]
            if running and state != "대기":
                continue
            cx = self._fresh_map.get(no)
            if not cx:
                continue
            b59, b84 = cx["bands"].get("59"), cx["bands"].get("84")
            label, tag = self._fresh_label(cx)
            vals[3] = fmt_price(b59["min_price"]) if b59 else "-"
            vals[4] = b59["listing_count"] if b59 else "-"
            vals[5] = fmt_price(b84["min_price"]) if b84 else "-"
            vals[6] = b84["listing_count"] if b84 else "-"
            vals[7] = label
            row_tag = "fail" if state == "실패" else "empty" if state == "매물 없음" else tag
            self.tree.item(iid, values=tuple(vals[:9]), tags=(row_tag,))
        self._update_table_summary()

    def _fresh_label(self, cx: dict[str, Any]) -> tuple[str, str]:
        bucket = cx.get("bucket") or "none"
        offers = [b for b in (cx.get("bands") or {}).values() if b is not None and b.get("age_days") is not None]
        age = min((b["age_days"] for b in offers), default=None)
        latest = min(offers, key=lambda b: b["age_days"]) if offers else None
        hhmm = ""
        if latest and latest.get("asked_at"):
            asked = str(latest["asked_at"])
            hhmm = asked[11:16] if len(asked) >= 16 else ""
        if bucket == "today":
            return (f"오늘 {hhmm}".strip(), "fresh")
        if bucket == "yesterday":
            return (f"어제 {hhmm}".strip(), "recent")
        if bucket == "week":
            return (f"{age}일 전" if age is not None else "7일 내"), "week"
        if bucket == "older":
            if latest and latest.get("date"):
                return str(latest["date"])[5:], "stale"
            return (f"{age}일 전" if age is not None else "오래됨"), "stale"
        return "미수집", "none"

    def _update_table_summary(self) -> None:
        if not self._tree_items:
            self.table_summary.configure(text="")
            return
        counts = {"fresh": 0, "recent": 0, "week": 0, "stale": 0, "none": 0, "run": 0, "done": 0, "fail": 0, "empty": 0, "wait": 0}
        for iid in self._tree_items.values():
            if self.tree.exists(iid):
                tags = self.tree.item(iid, "tags") or []
                if tags and tags[0] in counts:
                    counts[tags[0]] += 1
        self.table_summary.configure(
            text=f"오늘 최신 {counts['fresh']:,}  ·  미수집 {counts['none']:,}  ·  "
                 f"총 {len(self._tree_items):,}곳"
        )

    # ── UI state helpers ────────────────────────────────────────────────────

    def _pill(self, text: str, fg: str, bg: str) -> None:
        self.status_pill.configure(text=f"●  {text}", text_color=fg, fg_color=bg)

    def _log(self, msg: str) -> None:
        stamp = datetime.now().strftime("%H:%M:%S")
        self.log_box.configure(state="normal")
        self.log_box.insert("end", f"[{stamp}] {msg}\n")
        lines = int(self.log_box.index("end-1c").split(".")[0])
        if lines > 400:
            self.log_box.delete("1.0", f"{lines - 300}.0")
        self.log_box.see("end")
        self.log_box.configure(state="disabled")

    def _update_footer(self) -> None:
        token = "토큰 연결됨" if _read_token() else "토큰 없음"
        self.footer_lbl.configure(text=f"Railway: {self.settings.get('base_url', DEFAULT_URL)}  ·  {token}")

    def _scope_changed(self) -> None:
        if self.scope_var.get() == "직접 입력":
            self.custom_entry.grid()
        else:
            self.custom_entry.grid_remove()
        self._save_ui_settings()
        if not (self.worker and self.worker.is_alive()):
            self._preview()

    def _preview(self) -> None:
        """Show the complexes the chosen scope will visit, with their current freshness.

        Never leaves the table empty: 직접 입력 with no numbers yet previews all complexes.
        """
        seeds = _seeds()
        by_no = {str(c["complex_no"]): c for c in seeds}
        scope = self.scope_var.get()
        custom_empty = False
        if scope == "전체":
            targets = seeds
        elif scope == "앞 20곳":
            targets = seeds[:20]
        else:
            raw = self.custom_entry.get().replace("\n", ",").replace(" ", ",")
            nos = [p.strip() for p in raw.split(",") if p.strip()]
            if nos:
                targets = [by_no.get(no, {"complex_no": no, "name": no}) for no in nos]
            else:
                targets = seeds
                custom_empty = True
        self._fill_tree(targets)
        self.total = len(targets)
        if targets and not (self.worker and self.worker.is_alive()):
            if custom_empty:
                text = f"대기 중 — 직접 입력할 단지번호가 아직 없어 전체 {len(targets):,}곳을 미리 보여줍니다."
            else:
                text = f"대기 중 — {len(targets):,}개 단지 · [수집 시작]을 누르면 진행 상황이 표시됩니다."
            self.progress_msg.configure(text=text)
        self._update_table_summary()

    def _save_ui_settings(self) -> None:
        self.settings.update({
            "scope": self.scope_var.get(),
            "custom": self.custom_entry.get().strip(),
            "bands": [b for b, cb in (("59", self.cb59), ("84", self.cb84)) if cb.get()],
            "push": bool(self.push_var.get()),
        })
        try:
            _save_settings(self.settings)
        except OSError:
            pass

    def _open_settings(self) -> None:
        dlg = ctk.CTkToplevel(self)
        dlg.title("설정")
        dlg.geometry("540x310")
        dlg.resizable(False, False)
        dlg.configure(fg_color=SHELL)
        dlg.transient(self)
        dlg.grab_set()
        dlg.grid_columnconfigure(1, weight=1)

        ctk.CTkLabel(dlg, text="Railway 앱 주소", font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w", padx=(18, 10), pady=(20, 8)
        )
        url_entry = ctk.CTkEntry(dlg, height=36, corner_radius=9, fg_color=CARD, border_color=BORDER2,
                                 text_color=TEXT, font=ctk.CTkFont(FONT, 12))
        url_entry.grid(row=0, column=1, sticky="ew", padx=(0, 18), pady=(20, 8))
        url_entry.insert(0, self.settings.get("base_url", DEFAULT_URL))

        ctk.CTkLabel(dlg, text="수집 토큰", font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT).grid(
            row=1, column=0, sticky="w", padx=(18, 10), pady=8
        )
        tok_entry = ctk.CTkEntry(dlg, height=36, corner_radius=9, fg_color=CARD, border_color=BORDER2,
                                 text_color=TEXT, font=ctk.CTkFont(FONT, 12), show="•")
        tok_entry.grid(row=1, column=1, sticky="ew", padx=(0, 18), pady=8)
        tok_entry.insert(0, _read_token())

        ctk.CTkLabel(
            dlg, text="토큰은 data/ingest_token.txt 에 저장되고, Railway 의 NAVERLAND_INGEST_TOKEN 과 같아야 합니다.",
            font=ctk.CTkFont(FONT, 10), text_color=MUTED, wraplength=480, justify="left",
        ).grid(row=2, column=0, columnspan=2, sticky="w", padx=18, pady=(0, 8))

        result_lbl = ctk.CTkLabel(dlg, text="", font=ctk.CTkFont(FONT, 11), text_color=MUTED)
        result_lbl.grid(row=3, column=0, columnspan=2, sticky="w", padx=18, pady=(4, 8))

        def test_conn() -> None:
            base = url_entry.get().strip().rstrip("/")
            result_lbl.configure(text="연결 확인 중...", text_color=MUTED)
            dlg.update_idletasks()

            def go() -> None:
                try:
                    r = httpx.get(base + "/api/health", timeout=10)
                    ok = r.status_code == 200 and r.json().get("ok")
                    self.events.put(("settings_test", ok, r.status_code))
                except Exception as e:
                    self.events.put(("settings_test", None, f"{type(e).__name__}: {e}"))

            threading.Thread(target=go, daemon=True).start()

        def handle_test(ok: bool | None, detail: Any) -> None:
            if not dlg.winfo_exists():
                return
            if ok:
                result_lbl.configure(text="연결 정상 · Railway 앱이 응답합니다.", text_color=GREEN)
            elif ok is False:
                result_lbl.configure(text=f"응답은 왔지만 상태가 이상합니다 (HTTP {detail})", text_color=AMBER)
            else:
                result_lbl.configure(text=f"연결 실패: {detail}", text_color=RED)

        self._settings_test_handler = handle_test

        def save() -> None:
            self.settings["base_url"] = url_entry.get().strip().rstrip("/") or DEFAULT_URL
            try:
                _write_token(tok_entry.get().strip())
                _save_settings(self.settings)
            except OSError as e:
                result_lbl.configure(text=f"저장 실패: {e}", text_color=RED)
                return
            self._update_footer()
            self._log(f"설정을 저장했습니다. ({self.settings['base_url']})")
            dlg.destroy()
            self.refresh_freshness()

        btns = ctk.CTkFrame(dlg, fg_color="transparent")
        btns.grid(row=4, column=0, columnspan=2, sticky="ew", padx=18, pady=(8, 16))
        btns.grid_columnconfigure(0, weight=1)
        ghost = dict(height=36, corner_radius=9, fg_color=CARD, hover_color=SOFT, border_width=1,
                     border_color=BORDER2, text_color=BODY, font=ctk.CTkFont(FONT, 12))
        ctk.CTkButton(btns, text="연결 테스트", width=110, command=test_conn, **ghost).grid(row=0, column=1, padx=(0, 8))
        ctk.CTkButton(btns, text="취소", width=80, command=dlg.destroy, **ghost).grid(row=0, column=2, padx=(0, 8))
        ctk.CTkButton(btns, text="저장", width=80, height=36, corner_radius=9, fg_color=BLUE,
                      hover_color=BLUE_DARK, text_color="#FFFFFF", font=ctk.CTkFont(FONT, 12, "bold"),
                      command=save).grid(row=0, column=3)

    # ── crawl control ───────────────────────────────────────────────────────

    def _build_targets(self) -> list[dict[str, Any]] | None:
        seeds = _seeds()
        by_no = {str(c["complex_no"]): c for c in seeds}
        scope = self.scope_var.get()
        if scope == "전체":
            return seeds
        if scope == "앞 20곳":
            return seeds[:20]
        raw = self.custom_entry.get().replace("\n", ",").replace(" ", ",")
        nos = [p.strip() for p in raw.split(",") if p.strip()]
        if not nos:
            messagebox.showwarning(APP_NAME, "단지번호를 하나 이상 입력해 주세요. (예: 111515, 22675)")
            return None
        return [by_no.get(no, {"complex_no": no, "name": no}) for no in nos]

    def _reset_stats(self, total: int) -> None:
        self.total = total
        self.done = self.ok_complexes = self.failed = self.ok_prices = self.pushed = 0
        self.started_at = None
        self.progress_bar.set(0)
        self.progress_pct.configure(text="0%")
        self.progress_msg.configure(text="수집 준비 중...")
        self.crawl_stats_lbl.configure(text=f"처리 0 / {total:,} · 가격 0 · 전송 0 · 실패 0")
        self.current_lbl.configure(text="")

    def _fill_tree(self, targets: list[dict[str, Any]]) -> None:
        self.tree.delete(*self.tree.get_children())
        self._tree_items = {}
        self._rows = {}
        for c in targets:
            no, name = str(c["complex_no"]), c.get("name") or c.get("complex_name") or str(c["complex_no"])
            cx = self._fresh_map.get(no)
            district = str(c.get("district") or (cx or {}).get("district") or "-")
            hh = int(c.get("households") or c.get("household_cnt") or 0)
            hh_txt = f"{hh:,}" if hh else "-"
            iid = f"cx-{no}"
            self._tree_items[no] = iid
            self._rows[no] = {"name": name, "no": no, "district": district, "hh": hh_txt}
            if cx:
                b59, b84 = cx["bands"].get("59"), cx["bands"].get("84")
                label, tag = self._fresh_label(cx)
                values = (
                    no,
                    district,
                    hh_txt,
                    fmt_price(b59["min_price"]) if b59 else "-",
                    b59["listing_count"] if b59 else "-",
                    fmt_price(b84["min_price"]) if b84 else "-",
                    b84["listing_count"] if b84 else "-",
                    label,
                    "대기",
                )
            else:
                values = (no, district, hh_txt, "-", "-", "-", "-", "미수집", "대기")
                tag = "none"
            self.tree.insert("", "end", iid=iid, text=f"  {name}", values=values, tags=(tag,))

    def _update_row(self, no: str, prices: dict[str, tuple[int, int]] | None, error: str | None) -> None:
        iid = self._tree_items.get(no)
        if not iid:
            return
        meta = self._rows.get(no) or {"name": no, "no": no, "district": "-", "hh": "-"}
        num, district, hh = meta["no"], meta["district"], meta["hh"]
        if error:
            self.tree.item(iid, values=(num, district, hh, "-", "-", "-", "-", "실패", "실패"), tags=("fail",))
            return
        prices = prices or {}
        p59, c59 = prices.get("59", (None, None))
        p84, c84 = prices.get("84", (None, None))
        if prices:
            self.tree.item(
                iid,
                values=(num, district, hh, fmt_price(p59), c59 if c59 is not None else "-",
                        fmt_price(p84), c84 if c84 is not None else "-", f"오늘 {datetime.now():%H:%M}", "완료"),
                tags=("fresh",),
            )
        else:
            self.tree.item(
                iid,
                values=(num, district, hh, "-", "-", "-", "-", f"오늘 {datetime.now():%H:%M}", "매물 없음"),
                tags=("empty",),
            )

    def start_crawl(self) -> None:
        if self.worker and self.worker.is_alive():
            return
        bands = tuple(b for b, cb in (("59", self.cb59), ("84", self.cb84)) if cb.get())
        if not bands:
            messagebox.showwarning(APP_NAME, "59㎡ 또는 84㎡ 중 하나는 골라야 합니다.")
            return
        push = bool(self.push_var.get())
        token = _read_token()
        if push and not token:
            messagebox.showwarning(APP_NAME, "Railway 전송을 하려면 설정에서 수집 토큰을 넣어 주세요.")
            return
        targets = self._build_targets()
        if not targets:
            return
        self.stop_event = threading.Event()
        self._reset_stats(len(targets))
        self._fill_tree(targets)
        self._update_table_summary()
        self._save_ui_settings()
        self.start_btn.configure(state="disabled", text="수집 중...")
        self.stop_btn.configure(state="normal")
        self._pill("수집 중", BLUE, BLUE_SOFT)
        self.progress_msg.configure(text=f"0 / {len(targets):,} 단지 준비 중")
        self._log(f"수집 시작 — {len(targets):,}개 단지 · {'·'.join(b + '㎡' for b in bands)} · "
                  f"{'Railway 전송' if push else '로컬 확인만'}")
        self.worker = CrawlerWorker(
            targets, bands, self.settings.get("base_url", DEFAULT_URL).rstrip("/"), token, push,
            self.events, self.stop_event,
        )
        self.worker.start()

    def stop_crawl(self) -> None:
        if self.worker and self.worker.is_alive():
            self.stop_event.set()
            self.stop_btn.configure(state="disabled")
            self._pill("중지 중", AMBER, AMBER_SOFT)
            self._log("중지 요청 — 현재 요청이 끝나는 대로 멈춥니다.")

    def _poll_events(self) -> None:
        try:
            for _ in range(150):
                self._handle(self.events.get_nowait())
        except queue.Empty:
            pass
        except Exception:
            pass
        self.after(80, self._poll_events)

    def _handle(self, ev: tuple) -> None:
        kind = ev[0]
        if kind == "tray_action":
            action = ev[1]
            if action == "show":
                self._show_window()
            elif action == "start":
                self.start_crawl()
            elif action == "quit":
                self._quit()
        elif kind == "settings_test":
            handler = getattr(self, "_settings_test_handler", None)
            if handler:
                handler(ev[1], ev[2])
        elif kind == "freshness":
            self._apply_freshness(ev[1], quiet=bool(ev[2]) if len(ev) > 2 else False)
        elif kind == "freshness_error":
            _, detail, quiet, initial = ev
            self.last_sync_lbl.configure(text="●  Railway 현황을 불러오지 못했습니다")
            if not quiet:
                self._log(f"최신화 현황 조회 실패: {detail}")
        elif kind == "started":
            self.started_at = time.monotonic()
            self._current_base = ""
        elif kind == "current":
            _, i, no, name, _state = ev
            iid = self._tree_items.get(no)
            if iid:
                vals = list(self.tree.item(iid, "values"))
                if len(vals) >= 9:
                    vals[8] = "수집 중"
                    self.tree.item(iid, tags=("run",), values=tuple(vals))
                self.tree.see(iid)
            self.progress_msg.configure(text=f"수집 중 · {name} ({no})")
            self._current_base = f"{i:,} / {self.total:,} 단지 · 요청을 보내고 있습니다"
            self.current_lbl.configure(text=self._current_base)
        elif kind == "result":
            _, i, no, name, prices, error = ev
            self._update_row(no, prices, error)
            if error:
                self._log(f"실패  {name} ({no}) — {error}")
            elif prices:
                detail = " · ".join(f"{b}㎡ {fmt_price(p)} ({c}건)" for b, (p, c) in sorted(prices.items()))
                self._log(f"완료  {name} ({no}) — {detail}")
            else:
                self._log(f"없음  {name} ({no}) — 59/84㎡ 매물 없음")
            self._update_table_summary()
        elif kind == "progress":
            _, done, total, ok, failed, prices, pushed = ev
            self.done, self.ok_complexes, self.failed, self.ok_prices, self.pushed = done, ok, failed, prices, pushed
            frac = done / total if total else 0
            self.progress_bar.set(frac)
            self.progress_pct.configure(text=f"{frac * 100:.0f}%")
            if self.progress_msg.cget("text").startswith("수집 중"):
                self.progress_msg.configure(text=f"수집 중 · {done:,} / {total:,} 단지")
            self.crawl_stats_lbl.configure(
                text=f"처리 {done:,} / {total:,} · 가격 {prices:,} · 전송 {pushed:,} · 실패 {failed:,}"
            )
        elif kind == "pushed":
            self.pushed = int(ev[1])
            if time.monotonic() - self._last_fresh_call > 6.0:
                self.refresh_freshness(quiet=True)
        elif kind == "push_error":
            self._log(f"Railway 전송 실패: {ev[1]}")
            self._pill("전송 오류", AMBER, AMBER_SOFT)
        elif kind == "blocked":
            self._log(f"⚠ {ev[1]}")
            self._pill("차단 감지", RED, RED_SOFT)
        elif kind == "finished":
            s = ev[1]
            self.start_btn.configure(state="normal", text="▶  수집 시작")
            self.stop_btn.configure(state="disabled")
            if s.get("stopped"):
                self._pill("중지됨", AMBER, AMBER_SOFT)
                self.progress_msg.configure(text=f"중지됨 · {s['ok_complexes']:,}개 단지 처리")
                self._log(f"중지 완료 — 처리 {s['ok_complexes']:,}곳, 가격 {s['ok_prices']:,}건, 전송 {s['pushed']:,}건")
            else:
                self._pill("완료", GREEN, GREEN_SOFT)
                self.progress_bar.set(1)
                self.progress_pct.configure(text="100%")
                self.progress_msg.configure(text=f"수집 완료 · {s['ok_complexes']:,}곳 · 가격 {s['ok_prices']:,}건")
                self._log(
                    f"완료 — {s['seconds']:.0f}초 · 성공 {s['ok_complexes']:,}곳 / 실패 {s['failed']:,}곳 · "
                    f"가격 {s['ok_prices']:,}건 · Railway 전송 {s['pushed']:,}건"
                )
            self._current_base = ""
            self.current_lbl.configure(text="")
            self.refresh_freshness(quiet=True)
            try:
                if self.tray and self.no_tray is False:
                    self.tray.notify(APP_NAME, f"수집 완료 · 가격 {s['ok_prices']}건 · 전송 {s['pushed']}건")
            except Exception:
                pass

    def _tick_clock(self) -> None:
        if self.worker and self.worker.is_alive() and self.started_at:
            elapsed = int(time.monotonic() - self.started_at)
            base = self._current_base or f"{self.done:,} / {self.total:,} 단지"
            self.current_lbl.configure(text=f"{base} · {elapsed:,}초 경과")
        self.after(1000, self._tick_clock)

    def _auto_refresh(self) -> None:
        if not self.quitting and not self._refreshing and not (self.worker and self.worker.is_alive()):
            self.refresh_freshness(quiet=True)
        if not self.quitting:
            self.after(60000, self._auto_refresh)


def main() -> int:
    parser = argparse.ArgumentParser(description=APP_NAME)
    parser.add_argument("--no-tray", action="store_true")
    args = parser.parse_args()
    ctk.set_appearance_mode("light")
    app = CrawlerApp(no_tray=args.no_tray)
    app.mainloop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
