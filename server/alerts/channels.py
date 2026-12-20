"""Delivery of one message by Windows toast, Telegram or Discord.

A sender either delivers or raises AlertError, whose Korean message tells the owner what to fix and
never contains a secret.
"""

from __future__ import annotations

import json
import logging
import os
import subprocess
import sys
import time
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx

from .. import config

HTTP_TIMEOUT = 10.0
TOAST_TIMEOUT = 30.0
MAX_WAIT = 10.0  # longest pause a service may ask for before we give up on the message

TOAST_COMMAND = [
    str(Path(os.environ.get("SystemRoot", r"C:\Windows"), r"System32\WindowsPowerShell\v1.0\powershell.exe")),
    *("-NoLogo", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File"),
    str(Path(__file__).with_name("toast.ps1")),
]

# At DEBUG httpcore logs response headers, and the Location of a redirect would repeat the secret URL.
logging.getLogger("httpcore").setLevel(logging.INFO)


class AlertError(Exception):
    """A message could not be delivered."""


@dataclass(frozen=True)
class Message:
    title: str
    body: str
    place: str = ""  # tells apart complexes with names like 극동 or 대림
    url: str = f"http://127.0.0.1:{config.PORT}/#/alerts"  # opened by a click on the toast, on this PC only
    link: str = ""  # public page, for reading the message on a phone

    @property
    def text(self) -> str:
        return "\n".join(filter(None, [self.title, self.body, self.place, self.link]))


def _outside_tests_only() -> None:
    # A test that forgets to replace the senders must not reach the owner's screen or phone.
    if "pytest" in sys.modules or "PYTEST_CURRENT_TEST" in os.environ:
        raise AlertError("테스트 중에는 알림을 실제로 보내지 않습니다.")


# ── Windows ─────────────────────────────────────────────────────────────────

_TOASTS_OFF = {
    "DisabledForUser": "윈도우 알림이 꺼져 있습니다. 윈도우 설정 > 시스템 > 알림에서 알림을 켜 주세요.",
    "DisabledForApplication": "이 앱의 윈도우 알림이 꺼져 있습니다. 윈도우 설정 > 시스템 > 알림의 앱 목록에서 "
    "이 모니터(없으면 Windows PowerShell)를 켜 주세요.",
    "DisabledByGroupPolicy": "이 PC의 그룹 정책이 윈도우 알림을 막고 있습니다. PC 관리자에게 문의해 주세요.",
}


def toast_input(message: Message) -> bytes:
    """JSON in pure ASCII, so the code page of the console cannot garble it."""
    fields = {"title": message.title, "body": message.body, "place": message.place, "url": message.url}
    # XML has no way to write most control characters and would refuse the whole toast
    return json.dumps({k: "".join(c if c.isprintable() else " " for c in v) for k, v in fields.items()}).encode("ascii")


def _powershell(stdin: bytes) -> subprocess.CompletedProcess[bytes]:
    _outside_tests_only()
    return subprocess.run(
        TOAST_COMMAND, input=stdin, capture_output=True, timeout=TOAST_TIMEOUT, creationflags=subprocess.CREATE_NO_WINDOW
    )


def send_windows(cfg: dict[str, Any], message: Message) -> None:
    if sys.platform != "win32":
        raise AlertError("윈도우 알림은 윈도우 PC에서만 쓸 수 있습니다.")
    try:
        done = _powershell(toast_input(message))
    except subprocess.TimeoutExpired:
        raise AlertError("윈도우 알림이 응답하지 않습니다. PC를 다시 시작한 뒤 시도해 주세요.") from None
    except OSError:
        raise AlertError("윈도우 알림에 필요한 Windows PowerShell을 실행하지 못했습니다.") from None
    if done.returncode == 0:
        return
    if reason := _TOASTS_OFF.get(done.stdout.decode("ascii", "replace").strip()):
        raise AlertError(reason)
    cause = " ".join(done.stderr.decode("oem", "replace").split())[:200]
    raise AlertError(f"윈도우 알림을 띄우지 못했습니다. ({cause or f'종료 코드 {done.returncode}'})")


# ── Telegram and Discord ────────────────────────────────────────────────────


def _transport() -> httpx.BaseTransport:
    _outside_tests_only()
    return httpx.HTTPTransport()


def _post(service: str, url: str, secret: str, payload: dict[str, Any], hints: dict[int, str]) -> None:
    # Straight to the transport: httpx.Client logs every URL at INFO, and these URLs contain the secret.
    request = httpx.Request(
        "POST",
        url,
        json=payload,
        headers={"User-Agent": "python-httpx"},
        extensions={"timeout": httpx.Timeout(HTTP_TIMEOUT).as_dict()},
    )
    for may_retry in (True, False):
        try:
            with _transport() as transport:
                response = transport.handle_request(request)
                response.read()
        except httpx.TimeoutException:
            raise AlertError(f"{service} 서버가 응답하지 않습니다. 잠시 뒤 다시 시도해 주세요.") from None
        except httpx.HTTPError:
            raise AlertError(f"{service} 서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.") from None
        if response.is_success:
            return
        try:
            answer = response.json()
        except ValueError:
            answer = None
        answer = answer if isinstance(answer, dict) else {}
        status, wait = response.status_code, _wait_asked(answer)
        if status != 429 or not may_retry or not 0 <= wait <= MAX_WAIT:
            break
        time.sleep(wait)

    if status == 429:
        hint = "메시지를 너무 자주 보냈습니다. 잠시 뒤 다시 시도해 주세요."
    elif status >= 500:
        hint = "상대 서버에 문제가 있습니다. 잠시 뒤 다시 시도해 주세요."
    else:
        hint = hints.get(status, "요청이 거절됐습니다.")
    said = str(answer.get("description") or answer.get("message") or "").replace(secret, "***")[:200]
    raise AlertError(f"{service}: {hint} (HTTP {status}{f', {said}' if said else ''})")


def _wait_asked(answer: dict[str, Any]) -> float:
    """Seconds to wait after a 429: Discord puts it at the top level, Telegram under ``parameters``."""
    parameters = answer.get("parameters")
    value = answer.get("retry_after", parameters.get("retry_after") if isinstance(parameters, dict) else None)
    return float(value) if isinstance(value, (int, float)) else 1.0


def send_telegram(cfg: dict[str, Any], message: Message) -> None:
    token, chat_id = cfg["bot_token"], cfg["chat_id"]
    if not token:
        raise AlertError("텔레그램: 봇 토큰이 없습니다. @BotFather 에서 봇을 만들고 받은 토큰을 설정에 넣어 주세요.")
    if not chat_id:
        raise AlertError("텔레그램: 채팅 ID가 없습니다. 알림을 받을 채팅의 ID를 설정에 넣어 주세요.")
    bad_token = "봇 토큰이 올바르지 않습니다. @BotFather 에서 토큰을 다시 복사해 주세요."
    _post(
        "텔레그램",
        f"https://api.telegram.org/bot{token}/sendMessage",
        token.rpartition(":")[2],
        {"chat_id": chat_id, "text": message.text, "link_preview_options": {"is_disabled": True}},
        {
            400: "채팅 ID가 맞는지 확인하고, 텔레그램에서 봇에게 먼저 아무 말이나 보내 주세요.",
            401: bad_token,
            403: "봇이 이 채팅에 글을 쓸 수 없습니다. 봇 차단을 풀거나 대화방에 봇을 초대해 주세요.",
            404: bad_token,
        },
    )


def send_discord(cfg: dict[str, Any], message: Message) -> None:
    url = cfg["webhook_url"]
    if not url:
        raise AlertError("디스코드: 웹훅 주소가 없습니다. 채널 설정 > 연동 > 웹훅에서 주소를 복사해 설정에 넣어 주세요.")
    gone = "웹훅이 삭제됐거나 주소가 잘못됐습니다. 채널 설정 > 연동 > 웹훅에서 주소를 다시 복사해 주세요."
    _post(
        "디스코드",
        url,
        url.rpartition("/")[2],
        {"content": message.text, "allowed_mentions": {"parse": []}, "flags": 4},  # 4 = no link previews
        {401: gone, 403: gone, 404: gone},
    )


SENDERS: dict[str, Callable[[dict[str, Any], Message], None]] = {
    "windows": send_windows,
    "telegram": send_telegram,
    "discord": send_discord,
}
LABELS = {"windows": "윈도우", "telegram": "텔레그램", "discord": "디스코드"}


def deliver(channel: str, cfg: dict[str, Any], message: Message) -> str | None:
    """Send one message and return what went wrong, if anything. Never raises."""
    try:
        SENDERS[channel](cfg, message)
    except AlertError as exc:
        return str(exc)
    except Exception as exc:  # its text might contain a secret, its type cannot
        return f"{LABELS[channel]}: 알림을 보내지 못했습니다. ({type(exc).__name__})"
    return None
