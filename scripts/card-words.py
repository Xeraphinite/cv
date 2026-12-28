"""Set the four words of the About text in pixels, for the back of the name card.

    uv run --no-project --with fonttools --with pillow \
        python scripts/card-words.py <Cubic_11.ttf>

Run it again when a word between `<BioMark>` tags changes; `pnpm cv:test` tells
you. The face is Cubic 11 (SIL Open Font License 1.1, github.com/ACh-K/Cubic-11).
Only these pixels go on the site, not the font.
"""

import json
import re
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DATA = {"en": "cv.toml", "zh": "cv.zh.toml", "ja": "cv.ja.toml"}
# Where a word that is wider than the card opens for a model.
OPENINGS = [
    "novice|researcher",
    "CJK language|drifter",
    "junior design|engineer",
    "rhythm game|maniac",
    "科研|新手",
    "CJK 语言|漂流者",
    "初级|设计工程师",
    "音游|狂人",
    "駆け出しの|研究者",
    "CJK 言語の|漂流者",
    "ジュニア|デザインエンジニア",
    "音ゲー|狂",
]
SIZE = 12

path = sys.argv[1]
font = ImageFont.truetype(path, SIZE)
known = TTFont(path).getBestCmap()


def pixels(text):
    """The rows of a text from the first to the last that is used, as 0 and 1."""
    missing = [c for c in text if ord(c) not in known]
    if missing:
        sys.exit(f"The face has no {missing}")
    image = Image.new("1", (int(font.getlength(text)) + 2, 16))
    draw = ImageDraw.Draw(image)
    draw.fontmode = "1"
    draw.text((0, 1), text, font=font, fill=1)
    box = image.getbbox()
    image = image.crop(box)
    return [
        "".join("1" if image.getpixel((x, y)) else "0" for x in range(image.width))
        for y in range(image.height)
    ], box[1]


words = {}
for locale, name in DATA.items():
    source = (ROOT / "data" / name).read_text(encoding="utf8")
    words[locale] = {}
    for effect, text in re.findall(r"<BioMark effect=\"(\w+)\">(.*?)</BioMark>", source, re.S):
        text = re.sub(r"<[^>]+>|[\u200b\u2060]", "", text)
        parts = next(
            (o.split("|") for o in OPENINGS if text in (o.replace("|", " "), o.replace("|", ""))),
            None,
        )
        if parts is None:
            sys.exit(f"Say in OPENINGS where {text!r} opens")
        whole = pixels(text)
        # The parts stand on one line, so both keep the height of the whole word.
        halves = []
        for part in parts:
            rows, top = pixels(part)
            before = top - whole[1]
            after = len(whole[0]) - before - len(rows)
            blank = "0" * len(rows[0])
            halves.append([blank] * before + rows + [blank] * after)
        words[locale][effect] = {"text": text, "whole": whole[0], "parts": halves}

target = ROOT / "lib" / "name-card" / "words.generated.json"
target.parent.mkdir(exist_ok=True)
target.write_text(json.dumps(words, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf8", newline="\n")
for locale, said in words.items():
    print(locale, {effect: word["text"] for effect, word in said.items()})
