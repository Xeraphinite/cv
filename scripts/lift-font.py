"""Moves every glyph of a font up, and changes nothing else about it.

    python scripts/lift-font.py <font> <part of the em>

CSS can make a face larger or smaller, but it cannot raise it. The Korean faces
stand lower on the line than the Chinese and Japanese ones beside them.
"""

import sys

from fontTools.ttLib import TTFont

path, part = sys.argv[1], float(sys.argv[2])
font = TTFont(path)
step = round(font["head"].unitsPerEm * part)
glyphs = font["glyf"]

for name in font.getGlyphOrder():
    glyph = glyphs[name]
    # A composite glyph follows its parts.
    if glyph.numberOfContours > 0:
        glyph.coordinates.translate((0, step))

for name in font.getGlyphOrder():
    glyphs[name].recalcBounds(glyphs)

font.save(path)
