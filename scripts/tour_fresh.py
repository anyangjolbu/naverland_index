"""Complexes that are finished in the city while the map still has a building site and the register the old blocks.

    python scripts/tour_fresh.py data/tour_work/seoul

puts what is written down here into every <district>.pickle of build_region.py that has the ground, and can be run again.
Afterwards build the tiles around with build_region.py --only and go on with tour_homes.py.

The outlines were read off the site plan of the sale, in the pixels of that plan. `marks` says where some of those pixels
are, in metres from tile 0,0, and the rest follows: turned, scaled and moved, never bent.
"""

from __future__ import annotations

import pickle
import sys
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

Line = list[tuple[float, float]]


@dataclass(frozen=True)
class Fresh:
    ground: str  # the site on the map
    name: str
    year: int
    marks: dict[tuple[float, float], tuple[float, float]]  # pixel of the plan: metres
    blocks: dict[str, tuple[int, Line]]  # number: floors, outline
    shops: dict[str, tuple[int, Line]] = field(default_factory=dict)
    roads: list[tuple[str, Line]] = field(default_factory=list)
    water: list[Line] = field(default_factory=list)
    gates: list[tuple[tuple[float, float], tuple[float, float], float]] = field(default_factory=list)  # where, a point further in, half the width there is


def moved(line: Line, x: float, y: float) -> Line:
    return [(a + x, b + y) for a, b in line]


CROSS = [(420, 449), (425, 443), (432, 446), (441, 453), (455, 441), (460, 440), (466, 446), (454, 460), (464, 466), (470, 475), (465, 481), (457, 482), (451, 477), (450, 470), (446, 474), (441, 483), (432, 490), (426, 485), (430, 481), (426, 476), (430, 472), (437, 468), (435, 464)]  # fmt: skip


def mall(x: float, y: float) -> tuple[float, float]:
    """The shops are on another drawing, turned by 14 degrees."""
    a, b = (x - 505) * 1.332, (y - 319) * 1.332
    return 371 + a * 0.970 + b * 0.243, 300 - a * 0.243 + b * 0.970


FRESH = [
    # 2026년 8월 입주. 층수는 최고 35층과 108동 26층이 알려졌고, 나머지는 조감도에서 101동의 높이에 견주어 읽었다
    Fresh(
        "w403019805", "래미안 트리니원", 2026,
        {(371, 303): (-638, -582), (778, 198): (-293, -487), (246, 432): (-744, -687), (840, 465): (-239, -721)},
        {
            "101": (35, [(407, 378), (419, 366), (418, 360), (423, 356), (426, 356), (437, 369), (424, 383), (428, 387), (444, 371), (456, 383), (445, 393), (435, 404), (432, 404)]),
            "102": (35, [(491, 362), (503, 351), (501, 338), (511, 336), (514, 345), (512, 354), (517, 359), (509, 367), (513, 371), (529, 356), (541, 367), (530, 378), (520, 389), (517, 389)]),
            "103": (35, [(585, 338), (597, 325), (595, 312), (605, 309), (609, 317), (606, 323), (607, 329), (611, 332), (603, 341), (607, 344), (624, 329), (636, 340), (625, 351), (613, 363), (611, 363)]),
            "104": (35, [(680, 310), (692, 299), (689, 286), (699, 284), (703, 291), (700, 298), (702, 303), (705, 307), (697, 316), (701, 320), (718, 304), (730, 315), (719, 326), (707, 338), (705, 338)]),
            "105": (22, [(739, 305), (751, 302), (750, 296), (759, 293), (761, 299), (774, 297), (781, 294), (780, 288), (788, 285), (790, 291), (798, 291), (801, 301), (743, 318)]),
            "106": (33, CROSS),
            "107": (35, [(590, 402), (594, 396), (598, 392), (605, 388), (612, 393), (619, 400), (615, 404), (627, 416), (633, 411), (638, 414), (649, 403), (659, 413), (643, 428), (637, 434), (632, 439), (622, 432), (620, 427), (595, 407)]),
            "108": (26, [(689, 372), (702, 360), (708, 363), (713, 370), (709, 375), (711, 380), (720, 387), (728, 380), (733, 384), (738, 377), (744, 377), (749, 383), (737, 395), (733, 396), (724, 406), (722, 406)]),
            "109": (22, [(757, 373), (770, 370), (768, 363), (777, 361), (779, 367), (790, 364), (791, 361), (798, 358), (797, 351), (805, 349), (807, 355), (816, 354), (818, 365), (793, 372), (795, 375), (760, 385)]),
            "110": (35, moved(CROSS, 10, 88)),
            "111": (35, moved(CROSS, 112, 63)),
            "112": (33, [(614, 507), (624, 496), (636, 507), (640, 503), (646, 508), (657, 498), (654, 492), (661, 485), (668, 480), (675, 483), (683, 493), (677, 498), (652, 523), (643, 531), (638, 527), (637, 523), (630, 521)]),
            "113": (30, [(711, 466), (719, 457), (727, 466), (732, 462), (740, 470), (750, 461), (751, 457), (747, 452), (752, 446), (759, 444), (771, 455), (738, 489), (729, 482), (724, 479)]),
            "114": (18, [(792, 447), (803, 444), (802, 438), (811, 436), (813, 442), (826, 438), (829, 449), (794, 459)]),
            "115": (26, [(315, 456), (327, 444), (331, 448), (334, 448), (339, 454), (335, 460), (343, 469), (350, 475), (356, 470), (361, 472), (372, 461), (382, 470), (361, 492), (362, 495), (354, 499), (351, 497)]),
            "116": (24, moved([(254, 437), (266, 425), (271, 428.5), (273, 428), (279, 434), (272, 441), (277, 445), (286, 436), (288, 437), (291, 434), (304, 445), (296, 454), (292, 452), (283, 463), (280, 463)], 8, -6)),
            "117": (29, moved([(333, 528), (345, 516), (350, 520), (352, 521), (358, 526), (353, 531), (361, 541), (369, 547.5), (375, 542), (380, 544), (391, 534), (400, 543), (381, 562), (382, 565), (373, 571), (369, 568)], 9, -7)),
        },
        {
            "나인반포 A동": (5, [mall(*p) for p in [(546, 322), (629, 322), (629, 348), (556, 348), (556, 338), (546, 338)]]),
            "나인반포 B동": (5, [mall(*p) for p in [(640, 323), (667, 322), (712, 322), (712, 328), (697, 328), (697, 338), (712, 338), (712, 348), (640, 348)]]),
            "나인반포 C동": (5, [mall(*p) for p in [(727, 322), (815, 322), (815, 336), (797, 336), (797, 342), (779, 342), (779, 347), (727, 347), (727, 338), (747, 338), (747, 328), (727, 328)]]),
        },
        [
            ("service", [mall(*p) for p in [(503, 308), (503, 342), (503, 372)]]),
            ("service", [mall(*p) for p in [(503, 343), (512, 347), (515, 355), (512, 363), (503, 367), (494, 363), (491, 355), (494, 347), (503, 343)]]),
            ("pedestrian", [(387, 352), (396, 410), (455, 418), (500, 405), (560, 392), (580, 380), (650, 372), (678, 350), (750, 335), (806, 325)]),
            ("pedestrian", [(396, 410), (390, 440), (402, 492), (450, 497), (510, 492), (590, 478), (640, 468), (695, 440), (720, 425), (780, 412), (822, 402)]),
            ("footway", [(402, 492), (412, 520), (408, 560), (420, 592)]),
            ("footway", [(510, 492), (500, 540), (495, 588)]),
            ("footway", [(500, 405), (512, 440), (510, 492)]),
            ("footway", [(570, 392), (600, 440), (590, 478)]),
            ("footway", [(590, 478), (596, 520), (612, 552)]),
            ("footway", [(695, 440), (700, 480), (706, 512)]),
            ("footway", [(396, 410), (332, 422), (312, 436), (311, 470), (345, 507), (402, 492)]),
        ],
        [[(521, 446), (535, 433), (552, 450), (547, 468), (526, 473)]],
        [(mall(503, 325), mall(503, 342), 9)],
    ),
]  # fmt: skip


def metres(marks: dict):
    """From the pixels of a plan to metres: the best turn, scale and shift for the marks."""
    a, b = (np.array(v, dtype=float) for v in (list(marks), list(marks.values())))
    a[:, 1] *= -1
    za, zb = a @ [1, 1j], b @ [1, 1j]
    turn = np.vdot(za - za.mean(), zb - zb.mean()) / np.vdot(za - za.mean(), za - za.mean())
    move = zb.mean() - turn * za.mean()

    def to(line: Line) -> Line:
        out = np.array([complex(x, -y) for x, y in line]) * turn + move
        return [(round(float(z.real), 2), round(float(z.imag), 2)) for z in out]

    return to


def put(found: dict[str, list], new: Fresh) -> bool:
    """Adds the complex to the areas and lines of a district. False if its ground is not there."""
    if not any(key == new.ground for key, *_ in found["areas"]):
        return False
    to, mark = metres(new.marks), f"x{new.ground}"
    close = lambda line: [*to(line), to(line)[0]]
    story = lambda n, each, top: {"building:levels": str(n), "height": f"{n * each + top:.1f}", "start_date": str(new.year)}
    site = {"landuse": "residential", "residential": "apartments", "name": new.name}
    areas = [(k, site if k == new.ground else t, p) for k, t, p in found["areas"] if not k.startswith(mark)]
    areas += [(f"{mark}-{n}", {"building": "apartments", "name": f"{n}동", **story(floors, 3.05, 4)}, [(close(line), [])]) for n, (floors, line) in new.blocks.items()]
    areas += [(f"{mark}-{n}", {"building": "retail", "name": n, **story(floors, 4.8, 1)}, [(close(line), [])]) for n, (floors, line) in new.shops.items()]
    areas += [(f"{mark}-w{n}", {"natural": "water", "water": "pond"}, [(close(line), [])]) for n, line in enumerate(new.water)]
    first = -int(new.ground[1:]) * 1000  # node numbers that the map does not have
    lines, node = [o for o in found["lines"] if o[0].get("fresh") != new.ground], {}
    for kind, line in new.roads:
        lines.append(({"highway": kind, "fresh": new.ground}, to(line), [node.setdefault(p, first - len(node)) for p in line]))
    found["areas"], found["lines"] = areas, lines
    return True


def main() -> None:
    for path in sorted(Path(sys.argv[1]).glob("11*.pickle")):
        found = pickle.loads(path.read_bytes())
        names = [new.name for new in FRESH if put(found, new)]
        if names:
            path.write_bytes(pickle.dumps(found))
            print(path.stem, ", ".join(names), flush=True)


if __name__ == "__main__":
    main()
