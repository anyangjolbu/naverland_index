import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from server import db, repo  # noqa: E402


@pytest.fixture
def db_path(tmp_path):
    path = tmp_path / "app.db"
    db.init_db(path)
    return path


@pytest.fixture
def conn(db_path):
    with db.session(db_path) as c:
        yield c


@pytest.fixture
def seeded(conn):
    """Two complexes: one clean 59㎡ type, one whose type mixes other areas."""
    repo.seed_complexes(
        conn,
        [
            dict(complex_no="111515", name="헬리오시티", district="송파구", dong="가락동", households=9510, rank=1, richgo_id="a1zUerj"),
            dict(complex_no="141005", name="강동밀레니얼중흥S-클래스", district="강동구", dong="천호동", households=999, rank=2, richgo_id="a5aNHtn"),
        ],
    )
    repo.upsert_unit_type(conn, complex_no="111515", pyeong_type=25, area_min=59.96, area_max=59.96, households=1000)
    repo.upsert_unit_type(conn, complex_no="141005", pyeong_type=24, area_min=50.48, area_max=59.97, households=215)
    return repo.unit_types(conn)
