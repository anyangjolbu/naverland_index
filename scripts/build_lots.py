"""Finds under which lot of the land register each Seoul complex reports its deals: complexes_lots.json.

    python scripts/build_lots.py tables dashboard-59.json dashboard-84.json

``tables`` holds the monthly tables of server/seoul_deals.py (202612.csv ...), the dashboards are the answers of
/api/mobile/dashboard?region=seoul&area=... . A deal known from there has the same day, price, floor and area in the
register, which leads to the lot. No complex is matched by its name alone, except those in BY_HAND.
"""

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from server.seoul_deals import SAME_AREA, read  # noqa: E402

# No deal in the dashboards yet; name, dong and year agree
BY_HAND = {
    "169837": ("서초구", "반포동", "0012", "0000"),  # 래미안원펜타스
    "1081": ("강남구", "청담동", "0134", "0038"),  # 청담자이
    "139920": ("송파구", "거여동", "0606", "0000"),  # 송파레이크힐
    "185578": ("성동구", "성수동1가", "0723", "0000"),  # 서울숲아이파크리버포레2차
}


def main(tables: str, *dashboards: str) -> None:
    index = defaultdict(list)
    for path in sorted(Path(tables).glob("20*.csv")):
        for r in read(path.read_bytes()):
            index[r.lot[0], r.deal.deal_date, r.deal.price, r.deal.floor].append(r)

    votes, names, lots_seen = defaultdict(Counter), defaultdict(set), {}
    for path in dashboards:
        for l in json.loads(Path(path).read_text(encoding="utf-8"))["listings"]:
            lots_seen[l["complex_no"]] = l["name"]
            for d in l["deals"]:
                same = [
                    r
                    for r in index[l["district"], d["date"], d["price"], d["floor"]]
                    if abs(r.deal.area - d["area"]) < SAME_AREA
                ]
                for lot in {r.lot for r in same}:
                    votes[l["complex_no"]][lot] += 1
                for r in same:
                    names[l["complex_no"], r.lot].add(r.building)

    found = {no: [lot] for no, lot in BY_HAND.items()}
    for no, count in votes.items():
        most = max(count.values())
        found[no] = sorted(lot for lot, n in count.items() if n * 3 >= most)  # one odd match is a coincidence
    shared = {lot for lot, n in Counter(lot for lots in found.values() for lot in lots).items() if n > 1}
    out = {}
    for no, lots in sorted(found.items()):
        out[no] = {"lots": [list(lot) for lot in lots]}
        if shared & set(lots):
            out[no]["names"] = sorted(set().union(*(names[no, lot] for lot in lots)))
            print("같은 땅:", lots_seen.get(no), out[no])
    text = ",\n".join(f"{json.dumps(no)}: {json.dumps(own, ensure_ascii=False)}" for no, own in out.items())
    (ROOT / "complexes_lots.json").write_text("{\n" + text + "\n}\n", encoding="utf-8", newline="\n")
    print(len(out), "단지, 못 찾음:", [name for no, name in lots_seen.items() if no not in out])


if __name__ == "__main__":
    main(*sys.argv[1:])
