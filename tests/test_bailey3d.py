"""Verification tests for the isolated Raemian One Bailey 3D 임장2 (GTA Edition) feature."""
from __future__ import annotations

import json
import re
from pathlib import Path

from fastapi.testclient import TestClient

from server.main import create_app

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "web_mobile" / "assets"
BAILEY_DIR = ASSETS / "bailey3d"

BAILEY_FILES = [
    "index.js",
    "shaders.js",
    "world.js",
    "entities.js",
    "fx.js",
    "hud.js",
    "bailey.css",
]


def _three_exports() -> tuple[str, set[str]]:
    text = (ASSETS / "vendor" / "three.js").read_text(encoding="utf-8")
    offered = {
        part.split(" as ")[-1].strip()
        for block in re.findall(r"export\s*\{([^}]*)\}", text)
        for part in block.split(",")
        if part.strip()
    }
    assert offered, "vendor/three.js export block not found"
    return text, offered


def _unpack(steps: list[int]) -> list[tuple[float, float]]:
    x = y = 0
    pts: list[tuple[float, float]] = []
    for dx, dy in zip(steps[::2], steps[1::2]):
        x += dx
        y += dy
        pts.append((x / 10.0, y / 10.0))
    return pts


def _point_in_ring(x: float, y: float, ring: list[tuple[float, float]]) -> bool:
    inside = False
    j = len(ring) - 1
    for i, (xi, yi) in enumerate(ring):
        xj, yj = ring[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-9) + xi):
            inside = not inside
        j = i
    return inside


def test_bailey3d_files_exist_and_imports_match_exports():
    three_text, three_exports = _three_exports()
    js_texts: dict[str, str] = {}
    for fname in BAILEY_FILES:
        path = BAILEY_DIR / fname
        assert path.exists() and path.stat().st_size > 500, f"missing or empty: {fname}"
        if fname.endswith(".js"):
            js_texts[fname] = path.read_text(encoding="utf-8")

    # Collect local module exports
    local_exports: dict[str, set[str]] = {}
    for fname, text in js_texts.items():
        syms = set(re.findall(r"export\s+(?:async\s+)?(?:function|class|const|let|var)\s+(\w+)", text))
        for grp in re.findall(r"export\s*\{([^}]+)\}", text):
            for tok in grp.split(","):
                t = tok.strip()
                if t:
                    syms.add(t.split(" as ")[-1].strip())
        local_exports[fname] = syms

    for fname, text in js_texts.items():
        # Every vendor/three.js import must exist in our bundled Three.js r188
        for m in re.finditer(r"import\s*\{([^}]+)\}\s*from\s*[\"']\.\./vendor/three\.js[^\"']*[\"']", text):
            for raw_sym in m.group(1).split(","):
                sym = raw_sym.strip().split(" as ")[0].strip()
                if sym:
                    assert sym in three_exports, f"{fname} imports unknown three.js export: {sym}"
        # Every shader chunk patch target must exist inside vendor/three.js
        for anchor in re.findall(r'\.replace\("(#include <[^>]+>)",', text):
            assert anchor in three_text, f"{fname} patches missing three.js shader anchor: {anchor}"
        # Every local ./xxx.js import must resolve and match an export in that module
        for m in re.finditer(r"import\s*\{([^}]+)\}\s*from\s*[\"']\.\/([^\"'?]+)[^\"']*[\"']", text):
            target_name = m.group(2)
            assert target_name in local_exports, f"{fname} imports missing local module: {target_name}"
            for raw_sym in m.group(1).split(","):
                sym = raw_sym.strip().split(" as ")[0].strip()
                if sym:
                    assert sym in local_exports[target_name], f"{fname} imports unknown {sym} from {target_name}"
        # Zero external CDN URLs (strict CSP default-src 'self')
        assert "https://unpkg.com" not in text and "https://cdn." not in text, f"external CDN in {fname}"


def test_bailey3d_assets_and_nav_tab_served(tmp_path):
    client = TestClient(create_app(db_path=tmp_path / "empty.db", start_scheduler=False))
    res = client.get("/")
    assert res.status_code == 200
    html = res.text
    # Claude's original 임장 tab remains intact alongside our isolated 임장2 tab
    assert 'id="nav-visit"' in html
    assert 'id="nav-visit2"' in html
    assert "임장2" in html

    for fname in BAILEY_FILES:
        r = client.get(f"/mobile/assets/bailey3d/{fname}")
        assert r.status_code == 200, f"failed serving {fname}: {r.status_code}"
        assert len(r.content) > 500


def test_one_bailey_real_23_towers_present_in_banpo_pack():
    pack = json.loads((ASSETS / "tour" / "107613.json").read_text(encoding="utf-8"))
    ob_zones = [z for z in pack["zones"][0] if "원베일리" in str(z[0])]
    assert ob_zones, "래미안원베일리 zone missing from 107613.json zones"
    ob_ring = _unpack(ob_zones[0][2][0][0])

    towers = []
    commercial = []
    for flat_b, h10, style, _base10 in pack["around"]:
        pts = _unpack(flat_b)
        cx = sum(p[0] for p in pts) / len(pts)
        cy = sum(p[1] for p in pts) / len(pts)
        if _point_in_ring(cx, cy, ob_ring):
            if style == 1 and (h10 / 10.0) >= 30.0:
                towers.append(h10 / 10.0)
            else:
                commercial.append(h10 / 10.0)

    assert len(towers) == 23, f"expected 23 Raemian One Bailey towers, got {len(towers)}"
    assert len(commercial) >= 4, f"expected One Bailey Square buildings, got {len(commercial)}"
