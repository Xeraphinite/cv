# /// script
# requires-python = ">=3.11"
# dependencies = ["shapely"]
# ///
"""Turns the countries of the world into dots, for the card of the visits.

    uv run scripts/world.py ne_50m_admin_0_countries.geojson

The file is from Natural Earth, which is in the public domain:
https://github.com/nvkelso/natural-earth-vector/tree/master/geojson

The map has the Pacific in the middle. Every country has at least one dot, so that
Singapore can be seen too. `lib/world.ts` holds the places of the dots by country.
"""

import json
import sys
from pathlib import Path

from shapely import STRtree, box
from shapely.geometry import Point, shape

COLUMNS = 144
CELL = 360 / COLUMNS
TOP, BOTTOM = 79, -56
ROWS = round((TOP - BOTTOM) / CELL)
WEST = -30
"""The map is cut here, in the Atlantic."""

features = json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))["features"]
lands = [
    (feature["properties"]["ISO_A2_EH"], shape(feature["geometry"]).buffer(0))
    for feature in features
]
lands = [(code, land) for code, land in lands if len(code) == 2 and code != "AQ"]
tree = STRtree([land for _, land in lands])

owner: dict[int, str] = {}
for row in range(ROWS):
    for column in range(COLUMNS):
        west = (WEST + column * CELL + 180) % 360 - 180
        cell = box(west, TOP - (row + 1) * CELL, west + CELL, TOP - row * CELL)
        parts = {}
        for i in tree.query(cell):
            code, land = lands[i]
            parts[code] = parts.get(code, 0) + land.intersection(cell).area
        if parts and sum(parts.values()) > 0.36 * cell.area:
            owner[row * COLUMNS + column] = max(parts, key=parts.get)


def nearest(land) -> int:
    middle: Point = max(getattr(land, "geoms", [land]), key=lambda part: part.area).representative_point()
    column = int(((middle.x - WEST) % 360) / CELL)
    row = min(ROWS - 1, max(0, int((TOP - middle.y) / CELL)))
    return row * COLUMNS + column


counts: dict[str, int] = {}
for code in owner.values():
    counts[code] = counts.get(code, 0) + 1
# A small country takes the dot of the sea or of a neighbour that has more.
for code, land in sorted(lands, key=lambda item: -item[1].area):
    if counts.get(code):
        continue
    place = nearest(land)
    rows_, columns_ = divmod(place, COLUMNS)
    around = sorted(
        (abs(dy) + abs(dx), (rows_ + dy) * COLUMNS + (columns_ + dx) % COLUMNS)
        for dy in range(-1, 2)
        for dx in range(-1, 2)
        if 0 <= rows_ + dy < ROWS
    )
    for _, spot in around:
        if spot not in owner or counts[owner[spot]] > 2:
            if spot in owner:
                counts[owner[spot]] -= 1
            owner[spot] = code
            counts[code] = 1
            break
    else:
        print("no room for", code)

# Dots in a row are written as the first one and their number.
by_code: dict[str, list[list[int]]] = {}
for place, code in sorted(owner.items()):
    runs = by_code.setdefault(code, [])
    if runs and place == sum(runs[-1]) and place % COLUMNS:
        runs[-1][1] += 1
    else:
        runs.append([place, 1])

out = Path(__file__).parent.parent / "lib" / "world.ts"
lines = [
    f'\t{code}: "{" ".join(f"{place}+{n}" if n > 1 else str(place) for place, n in runs)}",'
    for code, runs in sorted(by_code.items())
]
out.write_text(
    "// Made by scripts/world.py from Natural Earth (public domain). Do not edit.\n"
    f"export const COLUMNS = {COLUMNS};\nexport const ROWS = {ROWS};\n"
    '/** The dots of each country, counted from the upper left. "7+3" are 7, 8 and 9. */\n'
    "export const DOTS: Record<string, string> = {\n" + "\n".join(lines) + "\n};\n",
    encoding="utf8",
    newline="\n",
)
print(len(by_code), "countries,", len(owner), "dots,", out.stat().st_size, "bytes", ROWS, "rows")
for row in range(ROWS):
    print("".join({"JP": "J", "CN": "C", "HK": "H", "SG": "S", "KR": "K"}.get(owner.get(row * COLUMNS + c, ""), "." if row * COLUMNS + c in owner else " ") for c in range(COLUMNS)))
