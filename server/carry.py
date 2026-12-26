"""Everything the app has to remember, packed into one file: the database, the key of the invite links and the
reports of the 3D walk. On Cloudflare the disk is empty after every start, so the file lies outside (server/cloud.py)."""

from __future__ import annotations

import gzip
import io
import os
import sqlite3
import tarfile
import tempfile
from contextlib import closing
from pathlib import Path

DATABASE = "app.db"
BESIDE = ("multi.key", "tour_trace.json")


class CarryError(Exception):
    """The file is not one of ours."""


def pack(folder: Path) -> bytes:
    out = io.BytesIO()
    with gzip.GzipFile(fileobj=out, mode="wb", compresslevel=5, mtime=0) as z, tarfile.open(fileobj=z, mode="w") as tar:
        if (folder / DATABASE).exists():
            with tempfile.TemporaryDirectory(dir=folder) as spare:
                whole = Path(spare) / DATABASE  # the running database is spread over two files, a copy is whole
                with closing(sqlite3.connect(folder / DATABASE, timeout=30)) as src, closing(sqlite3.connect(whole)) as dst:
                    src.backup(dst)
                tar.add(whole, DATABASE)
        for name in BESIDE:
            if (folder / name).exists():
                tar.add(folder / name, name)
    return out.getvalue()


def unpack(folder: Path, packed: bytes) -> list[str]:
    """Put the files into the folder. Nothing is touched when one of them is broken. Returns their names."""
    folder.mkdir(parents=True, exist_ok=True)
    found: dict[str, bytes] = {}
    try:
        with tarfile.open(fileobj=io.BytesIO(packed), mode="r:gz") as tar:
            for name in (DATABASE, *BESIDE):
                try:
                    member = tar.extractfile(name)
                except KeyError:
                    continue
                if member is not None:
                    found[name] = member.read()
    except (tarfile.TarError, OSError, EOFError) as e:
        raise CarryError(f"묶음을 읽을 수 없습니다: {e}") from e
    if DATABASE not in found:
        raise CarryError("묶음에 데이터베이스가 없습니다")
    with tempfile.TemporaryDirectory(dir=folder) as spare:
        for name, data in found.items():
            (Path(spare) / name).write_bytes(data)
        try:
            with closing(sqlite3.connect(Path(spare) / DATABASE)) as conn:
                verdict = conn.execute("PRAGMA quick_check").fetchone()[0]
        except sqlite3.DatabaseError as e:
            raise CarryError(f"데이터베이스가 깨졌습니다: {e}") from e
        if verdict != "ok":
            raise CarryError(f"데이터베이스가 깨졌습니다: {verdict}")
        for old in ("-wal", "-shm"):
            (folder / (DATABASE + old)).unlink(missing_ok=True)
        for name in found:
            os.replace(Path(spare) / name, folder / name)
    return list(found)
