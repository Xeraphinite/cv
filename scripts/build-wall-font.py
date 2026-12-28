"""Cut the hand of the margin into slices for the message wall.

Visitors may write any character there, so the small files in app/fonts do not
do. The browser loads only the slices whose characters it shows. Which
characters go together follows the slices of Noto Sans SC and JP on Google
Fonts, where characters that are often used together share a slice.

Run it only when the face changes, after `pnpm fonts:build` has fetched it:

    uvx --with brotli --from fonttools python scripts/build-wall-font.py
"""

import hashlib
import re
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

FACE = Path("node_modules/.cache/wakaisho/BRWakaisho-Medium.ttf")
OUT = Path("public/fonts/hand")
# Google sends slices only to a browser that knows them.
AGENT = "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/140.0 Safari/537.36"
MIN, MAX = 60, 160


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


def is_common(char):
    """Han characters of the first standards of the mainland, Japan and Taiwan."""
    if not 0x3400 <= char <= 0x9FFF and char < 0xF900:
        return True
    text = chr(char)
    for encoding in ("gb2312", "shift_jis", "big5"):
        try:
            data = text.encode(encoding)
        except UnicodeEncodeError:
            continue
        # The second half of Big5 is for names of places and plants.
        if encoding != "big5" or data[0] < 0xC9:
            return True
    return False


def ranges_of(chars):
    runs = []
    for char in sorted(chars):
        if runs and runs[-1][1] == char - 1:
            runs[-1][1] = char
        else:
            runs.append([char, char])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in runs)


def cut(job):
    name, chars = job
    options = subset.Options()
    options.flavor = "woff2"
    options.notdef_outline = True
    options.layout_features = ["kern", "palt", "vert", "calt", "liga"]
    options.hinting = False
    font = subset.load_font(str(FACE), options)
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=chars)
    cutter.subset(font)
    file = OUT / f"{name}.woff2"
    subset.save_font(font, str(file), options)
    # Browsers keep a slice for a year, so its name changes with its content.
    mark = hashlib.sha256(file.read_bytes()).hexdigest()[:8]
    return file.rename(OUT / f"{name}-{mark}.woff2").name


def main():
    known = set(TTFont(FACE).getBestCmap())
    # Hangul stays in the sans, as in the margin.
    known -= set(range(0x1100, 0x1200)) | set(range(0xAC00, 0xD7B0))
    known = {char for char in known if is_common(char)}
    seen, slices, rest = set(), [], []
    for family in ("Noto+Sans+SC", "Noto+Sans+JP"):
        # The last slices of a family hold what is used most.
        for chars in reversed(list(google_slices(family))):
            fresh = [c for c in chars if c in known and c not in seen]
            seen.update(fresh)
            if len(fresh) >= MIN:
                slices += [fresh[i : i + MAX] for i in range(0, len(fresh), MAX)]
            else:
                rest += fresh
    slices += [rest[i : i + MAX] for i in range(0, len(rest), MAX)]

    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.woff2"):
        old.unlink()
    jobs = [(str(i), chars) for i, chars in enumerate(slices)]
    with ProcessPoolExecutor(6) as pool:
        files = list(pool.map(cut, jobs))
    (OUT / "hand.css").write_text(
        "/* BR Wakaisho (OFL), cut by scripts/build-wall-font.py. */\n"
        + "\n".join(
            '@font-face{font-family:"BR Wakaisho Wall";font-display:swap;'
            f"src:url({file})format(\"woff2\");unicode-range:{ranges_of(chars)}}}"
            for file, (_, chars) in zip(files, jobs)
        )
        + "\n",
        newline="\n",
    )
    size = sum(f.stat().st_size for f in OUT.iterdir())
    print(f"{len(seen)} characters, {len(jobs)} slices, {size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
