"""Make the hand of the message wall and cut it into slices.

Visitors may write any character there, so the small files in app/fonts do not
do. The browser loads only the slices whose characters it shows. Which
characters go together follows the slices of the Noto Sans families on Google
Fonts, where characters that are often used together share a slice.

Two faces write as one hand:

- 851 Tegaki Zatsu for Han characters, kana, their punctuation and figures.
  Its outlines get the pace of the other face: they climb to the right, differ a
  little in size, stand close to each other, and have thicker strokes.
- Hakgyoansim Deohagipen for Hangul and for the letters of English. It has no
  accented letters, so they are put together from its own signs. Its 1 looks
  like a slash and its 0 like a 6, so figures come from the first face, and so do
  Greek, Cyrillic and other letters, which this one has only in print.

Run it only when the hand changes. It takes a few minutes:

    uvx --with brotli --from fonttools python scripts/build-wall-font.py
"""

import hashlib
import math
import random
import re
import unicodedata
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

FAMILY = "Wall Hand"
BRUSH = Path("node_modules/.cache/wall/851tegaki_zatsu.ttf")
BRUSH_URL = "https://pm85122.onamae.jp/851tegaki_zatsu_normal_0883.ttf"
BRUSH_SHA256 = "e5290d6583e1aef725f07921aad69b9eaa83cf3408273cf840ff31842d118f0e"
BRUSH_PART = Path("node_modules/.cache/wall/brush.ttf")
PEN_SOURCE = Path("scripts/fonts/HakgyoansimDeohagipen.woff2")
PEN = Path("node_modules/.cache/wall/pen.ttf")
OUT = Path("public/fonts/hand")
# Google sends slices only to a browser that knows them.
AGENT = "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/140.0 Safari/537.36"
MIN, MAX = 60, 160

# How the first face is set in motion.
CLIMB, LEAN = math.tan(math.radians(4)), math.tan(math.radians(3))
LETTER_LEAN = math.tan(math.radians(9))
UNEVEN, TIGHT, KANA, INK = 0.05, 0.6, 0.9, 0.008

# The letters of the pen stand smaller in their square than Han characters do.
LETTERS, HANGUL = 1.34, 1.22
# Between the two dots of an ö.
DOTS = 170
MARKS = {
    "\u0300": "`",
    "\u0301": "´",
    "\u0302": "^",
    "\u0303": "˜",
    "\u0306": "˘",
    "\u0307": ".",
    "\u0308": "..",
    "\u030a": "˚",
    "\u030b": "˝",
    "\u030c": "ˇ",
    "\u0327": "¸",
    "\u0328": "˛",
}


def google_slices(family):
    url = f"https://fonts.googleapis.com/css2?family={family}&display=swap"
    request = urllib.request.Request(url, headers={"User-Agent": AGENT})
    css = urllib.request.urlopen(request).read().decode()
    for ranges in re.findall(r"unicode-range:\s*([^;]+);", css):
        chars = []
        for part in ranges.split(","):
            low, _, high = part.strip().removeprefix("U+").partition("-")
            chars += range(int(low, 16), int(high or low, 16) + 1)
        yield chars


def is_hangul(char):
    return 0x1100 <= char < 0x1200 or 0x3130 <= char < 0x3190 or 0xAC00 <= char < 0xD7B0


def ranges_of(chars):
    runs = []
    for char in sorted(chars):
        if runs and runs[-1][1] == char - 1:
            runs[-1][1] = char
        else:
            runs.append([char, char])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in runs)


def build_pen():
    """The second face at the size of the first, with accented letters."""
    source = TTFont(PEN_SOURCE)
    names, glyphs = source.getBestCmap(), source.getGlyphSet()

    def bounds(char):
        pen = BoundsPen(glyphs)
        glyphs[names[ord(char)]].draw(pen)
        return pen.bounds

    def stem(char):
        """An i or a j without its dot, which is the highest of its outlines."""
        whole = RecordingPen()
        glyphs[names[ord(char)]].draw(whole)
        outlines, best = [], None
        for call in whole.value:
            if call[0] == "moveTo":
                outlines.append([])
            outlines[-1].append(call)

        def height(outline):
            pen = BoundsPen(None)
            for name, points in outline:
                getattr(pen, name)(*points)
            return pen.bounds[1]

        best = max(outlines, key=height)
        rest = RecordingPen()
        rest.value = [call for outline in outlines if outline is not best for call in outline]
        return rest

    drawn, widths, cmap = {".notdef": TTGlyphPen(None).glyph()}, {".notdef": 500}, {}

    def write(char, scale, parts, sign=None):
        """Draw `parts`, each a character and how far it is moved."""
        outline = TTGlyphPen(None)
        pen = Cu2QuPen(outline, 1.0, reverse_direction=True)
        for part, x, y in parts:
            moved = TransformPen(pen, (scale, 0, 0, scale, x * scale, y * scale))
            if len(parts) > 1 and part in "ij" and y == 0:
                stem(part).replay(moved)
            else:
                glyphs[names[ord(part)]].draw(moved)
        name = f"u{ord(sign or char):04X}"
        drawn[name] = outline.glyph()
        widths[name] = round(glyphs[names[ord(parts[0][0])]].width * scale)
        cmap[ord(sign or char)] = name

    for code in names:
        char = chr(code)
        if is_hangul(code):
            write(char, HANGUL, [(char, 0, 0)])
        elif 0x20 <= code < 0x7F and char not in "0123456789":
            write(char, LETTERS, [(char, 0, 0)])
    # Its curly quotes are as large as commas.
    for sign, plain in zip("‘’“”", "''\"\""):
        write(plain, LETTERS, [(plain, 0, 0)], sign)
    for code in range(0xC0, 0x250):
        base, *marks = unicodedata.normalize("NFD", chr(code))
        if len(marks) != 1 or marks[0] not in MARKS or not "A" <= base <= "z":
            continue
        mark = MARKS[marks[0]]
        left, bottom, right, top = bounds(base)
        if base in "ij" and marks[0] < "\u0327":
            pen = BoundsPen(None)
            stem(base).replay(pen)
            left, bottom, right, top = pen.bounds
        low = bounds(mark[0])
        x = (left + right) / 2 - (low[0] + low[2]) / 2
        if marks[0] >= "\u0327":
            y = bottom - low[3] + 25
        else:
            # The hand leans, so what stands higher stands further to the right.
            x += (top - bottom) * 0.1
            y = top + (70 if mark[0] == "." else 30) - low[1]
        signs = [(mark[0], x + (i - (len(mark) - 1) / 2) * DOTS, y) for i in range(len(mark))]
        write(chr(code), LETTERS, [(base, 0, 0), *signs])

    font = FontBuilder(1000)
    font.setupGlyphOrder(list(drawn))
    font.setupCharacterMap(cmap)
    font.setupGlyf(drawn)
    font.setupHorizontalMetrics(
        {name: (width, drawn[name].xMin if drawn[name].numberOfContours else 0)
         for name, width in widths.items()}
    )
    font.setupHorizontalHeader(ascent=880, descent=-120)
    font.setupOS2(sTypoAscender=880, sTypoDescender=-120, usWinAscent=1100, usWinDescent=400)
    font.setupPost()
    font.setupNameTable({"copyright": source["name"].getDebugName(0)})
    font.save(PEN)
    return set(cmap)


def thicken(glyph, by):
    """Move every point outwards, so that a stroke gains twice as much."""
    points, parts, start, area = list(glyph.coordinates), [], 0, 0
    for end in glyph.endPtsOfContours:
        part = points[start : end + 1]
        start = end + 1
        parts.append(part)
        area += sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(part, part[1:] + part[:1]))
    side, moved = 1 if area < 0 else -1, []
    for part in parts:
        size = len(part)
        for i, (x, y) in enumerate(part):
            others = [part[(i + step) % size] for step in range(1, size)]
            after = next((p for p in others if p != (x, y)), (x, y))
            before = next((p for p in reversed(others) if p != (x, y)), (x, y))
            normals = []
            for a, b in ((before, (x, y)), ((x, y), after)):
                dx, dy = b[0] - a[0], b[1] - a[1]
                length = math.hypot(dx, dy) or 1
                normals.append((-dy / length * side, dx / length * side))
            nx, ny = normals[0][0] + normals[1][0], normals[0][1] + normals[1][1]
            square = nx * nx + ny * ny
            reach = min(2 / square, 1.4) if square > 0.2 else 0
            moved.append((round(x + nx * reach * by), round(y + ny * reach * by)))
    glyph.coordinates = GlyphCoordinates(moved)


def set_in_motion(font):
    em, glyf, metrics = font["head"].unitsPerEm, font["glyf"], font["hmtx"]
    for code, name in font.getBestCmap().items():
        glyph, char = glyf[name], chr(code)
        if glyph.numberOfContours <= 0:
            continue
        if char in "，。、！？：；（）…":
            thicken(glyph, INK * em)
            glyph.recalcBounds(glyf)
            # A pen that moves on leaves less room than a square.
            lift = 0.16 if char == "（" else 0.05
            left, width = glyph.xMin, glyph.xMax - glyph.xMin
            glyph.coordinates = GlyphCoordinates(
                [(round(x - left + lift * em), y) for x, y in glyph.coordinates]
            )
            glyph.recalcBounds(glyf)
            metrics[name] = (round(width + em * {"，": 0.3, "。": 0.3, "、": 0.3, "…": 0.1}.get(char, 0.22)), glyph.xMin)
            continue
        if 0x3040 < code < 0x3100:
            size = KANA
        elif 0x3400 <= code < 0xA000 or 0xF900 <= code < 0xFB00 or char.isdecimal() or char in "々〆〇":
            size = 1
        elif char.isalpha() and code < 0x530:
            size = 1.05
        else:
            continue
        # Many strokes in one square stay apart only if they stay thin.
        thicken(glyph, INK * em * min(1, 260 / len(glyph.coordinates)))
        dice = random.Random(code * 7919)
        size *= 1 + UNEVEN * dice.uniform(-1, 1)
        lean = LETTER_LEAN if code < 0x530 and char.isalpha() else LEAN
        climb = 0 if code < 0x530 and char.isalpha() else CLIMB
        turn = math.radians(dice.uniform(-1, 1) * UNEVEN * 22)
        middle, base = (glyph.xMin + glyph.xMax) / 2, 0.36 * em
        rise = em * UNEVEN * 0.35 * dice.uniform(-1, 1)
        points = []
        for x, y in glyph.coordinates:
            x, y = (x - middle) * size, (y - base) * size
            x, y = x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn)
            points.append((x + y * lean, y + x * climb + base + rise))
        left = min(x for x, _ in points)
        width = max(x for x, _ in points) - left
        # Between its own square and the room that it really takes.
        advance = (1 - TIGHT) * metrics[name][0] + TIGHT * (width + em * 0.1)
        side = (advance - width) / 2
        glyph.coordinates = GlyphCoordinates(
            [(round(x - left + side), round(y)) for x, y in points]
        )
        glyph.recalcBounds(glyf)
        metrics[name] = (round(advance), glyph.xMin)


def part_of(source, chars, flavor=None):
    options = subset.Options()
    options.flavor = flavor
    options.notdef_outline = True
    options.layout_features = []
    options.hinting = False
    font = subset.load_font(str(source), options)
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=chars)
    cutter.subset(font)
    return font, options


def cut(job):
    name, source, chars = job
    font, options = part_of(source, chars, "woff2")
    if source == BRUSH_PART:
        set_in_motion(font)
    for name_id in (1, 4, 6, 16):
        font["name"].setName(FAMILY, name_id, 3, 1, 0x409)
    file = OUT / f"{name}.woff2"
    subset.save_font(font, str(file), options)
    # Browsers keep a slice for a year, so its name changes with its content.
    mark = hashlib.sha256(file.read_bytes()).hexdigest()[:8]
    return file.rename(OUT / f"{name}-{mark}.woff2").name


def main():
    if not BRUSH.exists():
        BRUSH.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(BRUSH_URL, BRUSH)
    if hashlib.sha256(BRUSH.read_bytes()).hexdigest() != BRUSH_SHA256:
        raise SystemExit(f"{BRUSH} has an unexpected checksum. Delete it and retry.")
    pen = build_pen()
    hangul = {char for char in pen if is_hangul(char)}
    # It has a few emoji, but the rest would come in colour.
    known = {
        c
        for c in TTFont(BRUSH, lazy=True).getBestCmap()
        if c < 0x1F000 or c >= 0x20000
    }
    known = {c for c in known if not is_hangul(c)} - pen

    jobs = []
    seen, rest = set(), []
    for family in ("SC", "JP", "HK", "TC"):
        # The last slices of a family hold what is used most.
        for chars in reversed(list(google_slices(f"Noto+Sans+{family}"))):
            fresh = [c for c in chars if c in known and c not in seen]
            seen.update(fresh)
            if len(fresh) >= MIN:
                jobs += [(BRUSH_PART, fresh[i : i + MAX]) for i in range(0, len(fresh), MAX)]
            else:
                rest += fresh
    jobs += [(BRUSH_PART, rest[i : i + MAX]) for i in range(0, len(rest), MAX)]
    # The whole face is large, and every slice has to open it.
    part_of(BRUSH, seen)[0].save(BRUSH_PART)
    # The Hangul of everyday words is a fifth of all of it.
    everyday = {c for c in hangul if chr(c).encode("euc-kr", "ignore")}
    jobs += [(PEN, sorted(pen - hangul))]
    for chars, size in ((sorted(everyday), 600), (sorted(hangul - everyday), 1800)):
        jobs += [(PEN, chars[i : i + size]) for i in range(0, len(chars), size)]
    jobs = [(str(i), source, chars) for i, (source, chars) in enumerate(jobs)]

    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.woff2"):
        old.unlink()
    with ProcessPoolExecutor(6) as pool:
        files = list(pool.map(cut, jobs))
    (OUT / "hand.css").write_text(
        "/* 851 Tegaki Zatsu and Hakgyoansim Deohagipen, changed and cut by\n"
        "   scripts/build-wall-font.py. See LICENSES.txt. */\n"
        + "\n".join(
            f'@font-face{{font-family:"{FAMILY}";font-display:swap;'
            f'src:url({file})format("woff2");unicode-range:{ranges_of(chars)}}}'
            for file, (_, _, chars) in zip(files, jobs)
        )
        + "\n",
        newline="\n",
    )
    size = sum(f.stat().st_size for f in OUT.glob("*.woff2"))
    print(f"{len(seen) + len(pen)} characters, {len(jobs)} slices, {size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
