"""네이버 부동산 호가 수집기 — Windows 작업 표시줄/트레이 GUI.

집 PC IP 에서 fin.land.naver.com 호가를 긁어 Railway 앱으로 보낸다.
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
from datetime import datetime
from pathlib import Path
from tkinter import messagebox, ttk
from typing import Any

import customtkinter as ctk
import httpx
from PIL import Image, ImageDraw, ImageTk

from server import config
from server.naver_offers import NaverClient, NaverError, _seeds, push_offers

try:  # 트레이는 있으면 좋고, 없어도 창은 그대로 돈다
    import pystray
except Exception:  # pragma: no cover
    pystray = None  # type: ignore[assignment]

APP_NAME = "네이버 호가 수집기"
DEFAULT_URL = "https://naverlandindex-production.up.railway.app"
SETTINGS_FILE = config.DATA_DIR / "crawler_settings.json"
TOKEN_FILE = config.DATA_DIR / "ingest_token.txt"
ICON_PNG = config.BASE_DIR / "web" / "assets" / "icon.png"

# palette
BG = "#0B1220"
PANEL = "#111B2E"
PANEL2 = "#16233A"
BORDER = "#243451"
TEXT = "#E7EEF9"
MUTED = "#8DA2C0"
DIM = "#627794"
BLUE = "#3B82F6"
BLUE_DARK = "#1D4ED8"
GREEN = "#22C55E"
GREEN_BG = "#123526"
AMBER = "#F59E0B"
AMBER_BG = "#3A2A0D"
RED = "#EF4444"
RED_BG = "#3B1518"
CYAN = "#22D3EE"
PURPLE = "#A78BFA"

FONT = "Malgun Gothic"
FONT_NUM = "Segoe UI"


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
    out = {"base_url": DEFAULT_URL, "scope": "전체", "bands": ["59", "84"], "push": True}
    try:
        stored = json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
        if isinstance(stored, dict):
            out.update({k: stored[k] for k in out if k in stored})
    except (OSError, ValueError):
        pass
    if not isinstance(out.get("bands"), list):
        out["bands"] = ["59", "84"]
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
                except NaverError as e:
                    failed += 1
                    self.events.put(("result", i, no, name, None, str(e)))
                    self.events.put(("progress", i, total, 0, failed, ok_prices, pushed))
                    continue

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
                    except Exception as e:  # network to Railway can drop; keep collecting locally
                        self.events.put(("push_error", str(e)))
                    pending = []

            if pending and self.push and not self.stop_event.is_set():
                try:
                    pushed += push_offers(pending, self.base_url, self.token)
                    self.events.put(("pushed", pushed))
                except Exception as e:
                    self.events.put(("push_error", str(e)))
            self.events.put(
                ("finished", {"stopped": False, "total": total, "ok_complexes": ok_complexes,
                              "failed": failed, "ok_prices": ok_prices, "pushed": pushed,
                              "seconds": time.monotonic() - started})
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
        self._img_icon: Any = None
        self._img_logo: Any = None
        self._tree_items: dict[str, str] = {}
        self._rows: dict[str, tuple[str, str]] = {}
        self._current_base = ""

        self.title(APP_NAME)
        self.geometry("1160x820")
        self.minsize(980, 700)
        self.configure(fg_color=BG)
        self._set_icon()
        self._set_style()

        self._build()
        self.protocol("WM_DELETE_WINDOW", self._on_close)
        self._poll_events()
        self._tick_clock()

        if not self.no_tray:
            self._start_tray()
        self._preview()
        self._log("준비 완료. 범위와 평형을 고른 뒤 [수집 시작]을 누르세요.")
        if not _read_token():
            self._log("수집 토큰이 없습니다. 오른쪽 위 [설정]에서 Railway 토큰을 넣어 주세요.")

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
            background=PANEL2, fieldbackground=PANEL2, foreground=TEXT,
            rowheight=31, borderwidth=0, font=(FONT, 10),
        )
        style.map("Crawler.Treeview", background=[("selected", "#1D4ED8")], foreground=[("selected", "#FFFFFF")])
        style.configure(
            "Crawler.Treeview.Heading",
            background=PANEL, foreground=MUTED, borderwidth=0, relief="flat",
            font=(FONT, 10, "bold"), padding=(6, 8),
        )
        style.map("Crawler.Treeview.Heading", background=[("active", PANEL2)])
        style.configure(
            "Crawler.Vertical.TScrollbar",
            background=PANEL2, troughcolor=BG, bordercolor=BG, arrowcolor=MUTED, borderwidth=0,
        )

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
            self.tray.notify("네이버 호가 수집기", "작업 표시줄 트레이에서 계속 실행 중입니다.")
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

    def _build(self) -> None:
        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(4, weight=1)
        pad = 18

        # header
        head = ctk.CTkFrame(self, fg_color="transparent")
        head.grid(row=0, column=0, sticky="ew", padx=pad, pady=(pad, 10))
        head.grid_columnconfigure(1, weight=1)
        try:
            logo = ctk.CTkImage(light_image=Image.open(ICON_PNG), dark_image=Image.open(ICON_PNG), size=(38, 38))
            ctk.CTkLabel(head, image=logo, text="").grid(row=0, column=0, rowspan=2, padx=(0, 12))
            self._img_logo = logo
        except Exception:
            pass
        ctk.CTkLabel(head, text=APP_NAME, font=ctk.CTkFont(FONT, 21, "bold"), text_color=TEXT, anchor="w").grid(
            row=0, column=1, sticky="sw"
        )
        ctk.CTkLabel(
            head, text="fin.land.naver.com 호가 수집  →  Railway 실시간 전송",
            font=ctk.CTkFont(FONT, 11), text_color=MUTED, anchor="w",
        ).grid(row=1, column=1, sticky="nw")

        self.status_pill = ctk.CTkLabel(
            head, text="●  대기 중", font=ctk.CTkFont(FONT, 12, "bold"),
            text_color=GREEN, fg_color=GREEN_BG, corner_radius=15, padx=14, pady=6,
        )
        self.status_pill.grid(row=0, column=2, rowspan=2, sticky="e", padx=(10, 0))
        ctk.CTkButton(
            head, text="설정", width=78, height=34, corner_radius=10, fg_color=PANEL2, hover_color="#223554",
            border_width=1, border_color=BORDER, text_color=TEXT, font=ctk.CTkFont(FONT, 12),
            command=self._open_settings,
        ).grid(row=0, column=3, rowspan=2, padx=(10, 0))

        # stat cards
        stats = ctk.CTkFrame(self, fg_color="transparent")
        stats.grid(row=1, column=0, sticky="ew", padx=pad, pady=(0, 12))
        for i in range(4):
            stats.grid_columnconfigure(i, weight=1, uniform="stat")
        self.card_total = self._stat_card(stats, 0, "전체 단지", "0", "수집 대상", CYAN)
        self.card_done = self._stat_card(stats, 1, "처리 완료", "0", "성공 0 · 실패 0", BLUE)
        self.card_prices = self._stat_card(stats, 2, "확인한 가격", "0", "59㎡ · 84㎡", GREEN)
        self.card_pushed = self._stat_card(stats, 3, "Railway 전송", "0", "DB 저장 건수", PURPLE)

        # controls
        ctl = ctk.CTkFrame(self, fg_color=PANEL, corner_radius=14, border_width=1, border_color=BORDER)
        ctl.grid(row=2, column=0, sticky="ew", padx=pad, pady=(0, 12))
        ctl.grid_columnconfigure(4, weight=1)

        ctk.CTkLabel(ctl, text="범위", font=ctk.CTkFont(FONT, 11, "bold"), text_color=MUTED).grid(
            row=0, column=0, padx=(16, 8), pady=14, sticky="w"
        )
        self.scope_var = tk.StringVar(value=self.settings.get("scope", "전체"))
        self.scope = ctk.CTkSegmentedButton(
            ctl, values=["전체", "앞 20곳", "직접 입력"], variable=self.scope_var,
            command=lambda _v: self._scope_changed(), height=34, corner_radius=9,
            selected_color=BLUE, selected_hover_color=BLUE_DARK, unselected_color=PANEL2,
            unselected_hover_color="#20314D", text_color=TEXT, font=ctk.CTkFont(FONT, 12),
        )
        self.scope.grid(row=0, column=1, padx=(0, 14), pady=12, sticky="w")

        self.custom_entry = ctk.CTkEntry(
            ctl, width=170, height=34, corner_radius=9, fg_color=PANEL2, border_color=BORDER,
            placeholder_text="단지번호 (예: 111515, 22675)", font=ctk.CTkFont(FONT, 11),
        )
        self.custom_entry.grid(row=0, column=2, padx=(0, 12), pady=12, sticky="w")
        self.custom_entry.grid_remove()

        btns = {"fg_color": PANEL2, "hover_color": "#223554", "border_width": 1, "border_color": BORDER,
                "corner_radius": 9, "height": 34, "font": ctk.CTkFont(FONT, 12), "text_color": TEXT}
        self.cb59 = ctk.CTkCheckBox(ctl, text="59㎡", command=self._save_ui_settings, checkbox_width=20, checkbox_height=20,
                                    corner_radius=6, border_width=2, border_color=MUTED, fg_color=BLUE, hover_color=BLUE_DARK,
                                    text_color=TEXT, font=ctk.CTkFont(FONT, 12))
        self.cb59.grid(row=0, column=3, padx=(0, 6), pady=12)
        self.cb84 = ctk.CTkCheckBox(ctl, text="84㎡", command=self._save_ui_settings, checkbox_width=20, checkbox_height=20,
                                    corner_radius=6, border_width=2, border_color=MUTED, fg_color=BLUE, hover_color=BLUE_DARK,
                                    text_color=TEXT, font=ctk.CTkFont(FONT, 12))
        self.cb84.grid(row=0, column=4, padx=(0, 10), pady=12, sticky="w")
        bands = self.settings.get("bands", ["59", "84"])
        if "59" in bands:
            self.cb59.select()
        if "84" in bands:
            self.cb84.select()

        self.push_var = tk.BooleanVar(value=bool(self.settings.get("push", True)))
        self.push_switch = ctk.CTkSwitch(ctl, text="Railway 전송", variable=self.push_var, command=self._save_ui_settings,
                                         progress_color=BLUE, button_color=TEXT, fg_color="#2B3B56", text_color=TEXT,
                                         font=ctk.CTkFont(FONT, 12))
        self.push_switch.grid(row=0, column=5, padx=(0, 14), pady=12)
        if self.push_var.get():
            self.push_switch.select()

        self.stop_btn = ctk.CTkButton(
            ctl, text="■  중지", width=98, height=36, corner_radius=10, fg_color=RED_BG, hover_color="#5A1F25",
            border_width=1, border_color="#7F2D34", text_color="#FFB4BB", font=ctk.CTkFont(FONT, 12, "bold"),
            command=self.stop_crawl, state="disabled",
        )
        self.stop_btn.grid(row=0, column=6, padx=(0, 8), pady=12)
        self.start_btn = ctk.CTkButton(
            ctl, text="▶  수집 시작", width=132, height=36, corner_radius=10, fg_color=BLUE, hover_color=BLUE_DARK,
            text_color="#FFFFFF", font=ctk.CTkFont(FONT, 13, "bold"), command=self.start_crawl,
        )
        self.start_btn.grid(row=0, column=7, padx=(0, 14), pady=12)

        # progress
        prog = ctk.CTkFrame(self, fg_color=PANEL, corner_radius=14, border_width=1, border_color=BORDER)
        prog.grid(row=3, column=0, sticky="ew", padx=pad, pady=(0, 12))
        prog.grid_columnconfigure(0, weight=1)
        self.progress_msg = ctk.CTkLabel(prog, text="대기 중 — 수집을 시작하면 진행 상황이 여기에 표시됩니다.",
                                         font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT, anchor="w")
        self.progress_msg.grid(row=0, column=0, sticky="w", padx=16, pady=(12, 6))
        self.progress_pct = ctk.CTkLabel(prog, text="0%", font=ctk.CTkFont(FONT_NUM, 12, "bold"), text_color=BLUE, anchor="e")
        self.progress_pct.grid(row=0, column=1, sticky="e", padx=16, pady=(12, 6))
        self.progress_bar = ctk.CTkProgressBar(prog, height=12, corner_radius=6, fg_color="#1B2A44", progress_color=BLUE)
        self.progress_bar.grid(row=1, column=0, columnspan=2, sticky="ew", padx=16, pady=(0, 8))
        self.progress_bar.set(0)
        self.current_lbl = ctk.CTkLabel(prog, text="", font=ctk.CTkFont(FONT, 10), text_color=MUTED, anchor="w")
        self.current_lbl.grid(row=2, column=0, columnspan=2, sticky="w", padx=16, pady=(0, 10))

        # table + log
        body = ctk.CTkFrame(self, fg_color="transparent")
        body.grid(row=4, column=0, sticky="nsew", padx=pad, pady=(0, 20))
        body.grid_columnconfigure(0, weight=1)
        body.grid_rowconfigure(0, weight=1)
        body.grid_rowconfigure(1, weight=0)

        table_card = ctk.CTkFrame(body, fg_color=PANEL, corner_radius=14, border_width=1, border_color=BORDER)
        table_card.grid(row=0, column=0, sticky="nsew", pady=(0, 10))
        table_card.grid_columnconfigure(0, weight=1)
        table_card.grid_rowconfigure(1, weight=1)
        ctk.CTkLabel(table_card, text="단지별 현황", font=ctk.CTkFont(FONT, 13, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w", padx=16, pady=(10, 6)
        )
        tree_wrap = tk.Frame(table_card, bg=PANEL2)
        tree_wrap.grid(row=1, column=0, sticky="nsew", padx=10, pady=(0, 10))
        tree_wrap.grid_columnconfigure(0, weight=1)
        tree_wrap.grid_rowconfigure(0, weight=1)
        cols = ("no", "price59", "cnt59", "price84", "cnt84", "state")
        self.tree = ttk.Treeview(tree_wrap, columns=cols, style="Crawler.Treeview", show="tree headings", height=10)
        self.tree.heading("#0", text="단지", anchor="w")
        self.tree.column("#0", width=280, minwidth=180, stretch=True, anchor="w")
        headings = {"no": ("단지번호", 95, "center"), "price59": ("59㎡ 최저가", 100, "center"),
                    "cnt59": ("건수", 60, "center"), "price84": ("84㎡ 최저가", 100, "center"),
                    "cnt84": ("건수", 60, "center"), "state": ("상태", 100, "center")}
        for key, (label, width, anchor) in headings.items():
            self.tree.heading(key, text=label, anchor=anchor)
            self.tree.column(key, width=width, minwidth=50, stretch=False, anchor=anchor)
        sb = ttk.Scrollbar(tree_wrap, orient="vertical", command=self.tree.yview, style="Crawler.Vertical.TScrollbar")
        self.tree.configure(yscrollcommand=sb.set)
        self.tree.grid(row=0, column=0, sticky="nsew")
        sb.grid(row=0, column=1, sticky="ns")
        self.tree.tag_configure("done", foreground="#BFE8D0")
        self.tree.tag_configure("empty", foreground=MUTED)
        self.tree.tag_configure("fail", foreground="#FCA5A5")
        self.tree.tag_configure("run", foreground=CYAN)
        self.tree.tag_configure("wait", foreground=DIM)

        log_card = ctk.CTkFrame(body, fg_color=PANEL, corner_radius=14, border_width=1, border_color=BORDER)
        log_card.grid(row=1, column=0, sticky="ew")
        log_card.grid_columnconfigure(0, weight=1)
        head_row = ctk.CTkFrame(log_card, fg_color="transparent")
        head_row.grid(row=0, column=0, sticky="ew", padx=16, pady=(8, 2))
        head_row.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(head_row, text="실시간 로그", font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w"
        )
        self.footer_lbl = ctk.CTkLabel(head_row, text="", font=ctk.CTkFont(FONT, 10), text_color=DIM, anchor="e")
        self.footer_lbl.grid(row=0, column=1, sticky="e")
        self.log_box = ctk.CTkTextbox(log_card, height=120, corner_radius=10, fg_color="#0A1322", border_width=0,
                                      text_color="#B9C9E0", font=ctk.CTkFont("Consolas", 11), wrap="word")
        self.log_box.grid(row=1, column=0, sticky="ew", padx=10, pady=(0, 10))
        self.log_box.configure(state="disabled")
        self._update_footer()

    def _stat_card(self, parent, col: int, title: str, value: str, sub: str, accent: str) -> dict[str, Any]:
        card = ctk.CTkFrame(parent, fg_color=PANEL, corner_radius=14, border_width=1, border_color=BORDER)
        card.grid(row=0, column=col, sticky="ew", padx=(0 if col == 0 else 10, 0))
        bar = ctk.CTkFrame(card, width=4, height=48, corner_radius=2, fg_color=accent)
        bar.grid(row=0, column=0, rowspan=3, padx=(12, 8), pady=14, sticky="ns")
        ctk.CTkLabel(card, text=title, font=ctk.CTkFont(FONT, 10), text_color=MUTED, anchor="w").grid(
            row=0, column=1, sticky="w", padx=(0, 10), pady=(10, 0)
        )
        val = ctk.CTkLabel(card, text=value, font=ctk.CTkFont(FONT_NUM, 23, "bold"), text_color=TEXT, anchor="w")
        val.grid(row=1, column=1, sticky="w", padx=(0, 10))
        sub_lbl = ctk.CTkLabel(card, text=sub, font=ctk.CTkFont(FONT, 10), text_color=DIM, anchor="w")
        sub_lbl.grid(row=2, column=1, sticky="w", padx=(0, 10), pady=(0, 10))
        return {"value": val, "sub": sub_lbl}

    # ── UI state helpers ────────────────────────────────────────────────────

    def _pill(self, text: str, fg: str, bg: str) -> None:
        self.status_pill.configure(text=f"●  {text}", text_color=fg, fg_color=bg)

    def _log(self, msg: str) -> None:
        stamp = datetime.now().strftime("%H:%M:%S")
        self.log_box.configure(state="normal")
        self.log_box.insert("end", f"[{stamp}] {msg}\n")
        # keep memory bounded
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
        """Show the complexes the chosen scope will visit before starting."""
        seeds = _seeds()
        scope = self.scope_var.get()
        if scope == "전체":
            targets = seeds
        elif scope == "앞 20곳":
            targets = seeds[:20]
        else:
            targets = []
        self._fill_tree(targets)
        self.total = len(targets)
        self.card_total["value"].configure(text=f"{len(targets):,}")
        self.card_total["sub"].configure(text="수집 대상" if targets else "단지번호를 입력하세요")
        if targets and not (self.worker and self.worker.is_alive()):
            self.progress_msg.configure(text=f"대기 중 — {len(targets):,}개 단지 · [수집 시작]을 누르면 진행 상황이 표시됩니다.")

    def _save_ui_settings(self) -> None:
        self.settings.update({
            "scope": self.scope_var.get(),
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
        dlg.geometry("520x300")
        dlg.resizable(False, False)
        dlg.configure(fg_color=BG)
        dlg.transient(self)
        dlg.grab_set()
        dlg.grid_columnconfigure(1, weight=1)

        ctk.CTkLabel(dlg, text="Railway 앱 주소", font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT).grid(
            row=0, column=0, sticky="w", padx=(18, 10), pady=(20, 8)
        )
        url_entry = ctk.CTkEntry(dlg, height=36, corner_radius=9, fg_color=PANEL2, border_color=BORDER,
                                 text_color=TEXT, font=ctk.CTkFont(FONT, 12))
        url_entry.grid(row=0, column=1, sticky="ew", padx=(0, 18), pady=(20, 8))
        url_entry.insert(0, self.settings.get("base_url", DEFAULT_URL))

        ctk.CTkLabel(dlg, text="수집 토큰", font=ctk.CTkFont(FONT, 12, "bold"), text_color=TEXT).grid(
            row=1, column=0, sticky="w", padx=(18, 10), pady=8
        )
        tok_entry = ctk.CTkEntry(dlg, height=36, corner_radius=9, fg_color=PANEL2, border_color=BORDER,
                                 text_color=TEXT, font=ctk.CTkFont(FONT, 12), show="•")
        tok_entry.grid(row=1, column=1, sticky="ew", padx=(0, 18), pady=8)
        tok_entry.insert(0, _read_token())

        ctk.CTkLabel(
            dlg, text="토큰은 data/ingest_token.txt 에 저장되고, Railway 의 NAVERLAND_INGEST_TOKEN 과 같아야 합니다.",
            font=ctk.CTkFont(FONT, 10), text_color=MUTED, wraplength=460, justify="left",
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
                    self.after(0, lambda: result_lbl.configure(
                        text=("연결 정상 · Railway 앱이 응답합니다." if ok else f"응답은 왔지만 상태가 이상합니다 (HTTP {r.status_code})"),
                        text_color=GREEN if ok else AMBER,
                    ))
                except Exception as e:
                    self.after(0, lambda: result_lbl.configure(text=f"연결 실패: {type(e).__name__}: {e}", text_color=RED))

            threading.Thread(target=go, daemon=True).start()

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

        btns = ctk.CTkFrame(dlg, fg_color="transparent")
        btns.grid(row=4, column=0, columnspan=2, sticky="ew", padx=18, pady=(8, 16))
        btns.grid_columnconfigure(0, weight=1)
        ctk.CTkButton(btns, text="연결 테스트", width=110, height=36, corner_radius=9, fg_color=PANEL2,
                      hover_color="#223554", border_width=1, border_color=BORDER, text_color=TEXT,
                      font=ctk.CTkFont(FONT, 12), command=test_conn).grid(row=0, column=1, padx=(0, 8))
        ctk.CTkButton(btns, text="취소", width=80, height=36, corner_radius=9, fg_color=PANEL2,
                      hover_color="#223554", border_width=1, border_color=BORDER, text_color=TEXT,
                      font=ctk.CTkFont(FONT, 12), command=dlg.destroy).grid(row=0, column=2, padx=(0, 8))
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
        self.card_total["value"].configure(text=f"{total:,}")
        self.card_total["sub"].configure(text="수집 대상")
        self.card_done["value"].configure(text="0")
        self.card_done["sub"].configure(text="성공 0 · 실패 0")
        self.card_prices["value"].configure(text="0")
        self.card_pushed["value"].configure(text="0")
        self.progress_bar.set(0)
        self.progress_pct.configure(text="0%")
        self.progress_msg.configure(text="수집 준비 중...")
        self.current_lbl.configure(text="")

    def _fill_tree(self, targets: list[dict[str, Any]]) -> None:
        self.tree.delete(*self.tree.get_children())
        self._tree_items = {}
        self._rows = {}
        for c in targets:
            no, name = str(c["complex_no"]), c.get("name") or c.get("complex_name") or str(c["complex_no"])
            iid = f"cx-{no}"
            self._tree_items[no] = iid
            self._rows[no] = (name, no)
            self.tree.insert("", "end", iid=iid, text=f"  {name}", values=(no, "-", "-", "-", "-", "대기"), tags=("wait",))

    def _update_row(self, no: str, prices: dict[str, tuple[int, int]] | None, error: str | None) -> None:
        iid = self._tree_items.get(no)
        if not iid:
            return
        name, num = self._rows.get(no, (no, no))
        if error:
            self.tree.item(iid, values=(num, "-", "-", "-", "-", "실패"), tags=("fail",))
            return
        prices = prices or {}
        p59, c59 = prices.get("59", (None, None))
        p84, c84 = prices.get("84", (None, None))
        state = "완료" if prices else "매물 없음"
        tag = "done" if prices else "empty"
        self.tree.item(
            iid,
            values=(num, fmt_price(p59), c59 if c59 is not None else "-",
                    fmt_price(p84), c84 if c84 is not None else "-", state),
            tags=(tag,),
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
        self._save_ui_settings()
        self.start_btn.configure(state="disabled", text="수집 중...")
        self.stop_btn.configure(state="normal")
        self._pill("수집 중", CYAN, "#0E2C3A")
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
            self._pill("중지 중", AMBER, AMBER_BG)
            self._log("중지 요청 — 현재 요청이 끝나는 대로 멈춥니다.")

    def _poll_events(self) -> None:
        try:
            for _ in range(120):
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
            return
        if kind == "started":
            self.started_at = time.monotonic()
            self._current_base = ""
        elif kind == "current":
            _, i, no, name, _state = ev
            iid = self._tree_items.get(no)
            if iid:
                self.tree.item(iid, tags=("run",), values=(
                    *self.tree.item(iid, "values")[:5], "수집 중"
                ))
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
        elif kind == "progress":
            _, done, total, ok, failed, prices, pushed = ev
            self.done, self.ok_complexes, self.failed, self.ok_prices, self.pushed = done, ok, failed, prices, pushed
            frac = done / total if total else 0
            self.progress_bar.set(frac)
            self.progress_pct.configure(text=f"{frac * 100:.0f}%")
            if self.progress_msg.cget("text").startswith("수집 중"):
                self.progress_msg.configure(text=f"수집 중 · {done:,} / {total:,} 단지")
            self.card_done["value"].configure(text=f"{done:,}")
            self.card_done["sub"].configure(text=f"성공 {ok:,} · 실패 {failed:,}")
            self.card_prices["value"].configure(text=f"{prices:,}")
            self.card_pushed["value"].configure(text=f"{self.pushed:,}")
        elif kind == "pushed":
            self.pushed = int(ev[1])
            self.card_pushed["value"].configure(text=f"{self.pushed:,}")
        elif kind == "push_error":
            self._log(f"Railway 전송 실패: {ev[1]}")
            self._pill("전송 오류", AMBER, AMBER_BG)
        elif kind == "finished":
            s = ev[1]
            self.start_btn.configure(state="normal", text="▶  수집 시작")
            self.stop_btn.configure(state="disabled")
            if s.get("stopped"):
                self._pill("중지됨", AMBER, AMBER_BG)
                self.progress_msg.configure(text=f"중지됨 · {s['ok_complexes']:,}개 단지 처리")
                self._log(f"중지 완료 — 처리 {s['ok_complexes']:,}곳, 가격 {s['ok_prices']:,}건, 전송 {s['pushed']:,}건")
            else:
                self._pill("완료", GREEN, GREEN_BG)
                self.progress_bar.set(1)
                self.progress_pct.configure(text="100%")
                self.progress_msg.configure(text=f"수집 완료 · {s['ok_complexes']:,}곳 · 가격 {s['ok_prices']:,}건")
                self._log(
                    f"완료 — {s['seconds']:.0f}초 · 성공 {s['ok_complexes']:,}곳 / 실패 {s['failed']:,}곳 · "
                    f"가격 {s['ok_prices']:,}건 · Railway 전송 {s['pushed']:,}건"
                )
            self._current_base = ""
            self.current_lbl.configure(text="")
            try:
                if self.tray and self.no_tray is False:
                    self.tray.notify("네이버 호가 수집기", f"수집 완료 · 가격 {s['ok_prices']}건 · 전송 {s['pushed']}건")
            except Exception:
                pass

    def _tick_clock(self) -> None:
        if self.worker and self.worker.is_alive() and self.started_at:
            elapsed = int(time.monotonic() - self.started_at)
            base = self._current_base or f"{self.done:,} / {self.total:,} 단지"
            self.current_lbl.configure(text=f"{base} · {elapsed:,}초 경과")
        self.after(1000, self._tick_clock)


def main() -> int:
    parser = argparse.ArgumentParser(description=APP_NAME)
    parser.add_argument("--no-tray", action="store_true")
    args = parser.parse_args()
    ctk.set_appearance_mode("dark")
    app = CrawlerApp(no_tray=args.no_tray)
    app.mainloop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
