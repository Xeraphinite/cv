"""Cut the hand of the margin out of Yozai. `pnpm fonts:build` runs this.

    python scripts/cut-margin-hand.py <source> <output> <characters>

The part gets no name of its own, because Yozai is a reserved name. Some
things are added that the whole face lacks: browsers can take the empty half off
its brackets and stops (`halt`), a Chinese colon stands to the left in its square
(`locl`), and the hyphen is no longer as long as a dash.
"""

import sys

from fontTools import subset
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

source, output, characters = sys.argv[1:]

options = subset.Options()
options.flavor = "woff2"
options.layout_features = ["*"]
options.obfuscate_names = True
font = subset.load_font(source, options)
cutter = subset.Subsetter(options)
cutter.populate(text=characters)
cutter.subset(font)

names, glyf, metrics = font.getBestCmap(), font["glyf"], font["hmtx"]
em = font["head"].unitsPerEm

hyphen = glyf[names[ord("-")]]
hyphen.coordinates = GlyphCoordinates([(round(x * 0.62), y) for x, y in hyphen.coordinates])
hyphen.recalcBounds(glyf)
metrics[names[ord("-")]] = (round(metrics[names[ord("-")]][0] * 0.62), hyphen.xMin)

half = em // 2
rules = []
for signs, shift in (("（「『【《〈“‘", -half), ("）」』】》〉，。、”’", 0)):
    for sign in signs:
        name = names.get(ord(sign))
        if name and metrics[name][0] == em:
            rules.append(f"pos {name} <{shift} 0 {-half} 0>;")
to_the_left = [
    f"pos {names[ord(sign)]} <{em // 9 - glyf[names[ord(sign)]].xMin} 0 0 0>;"
    for sign in "：；！？"
    if ord(sign) in names
]
addOpenTypeFeaturesFromString(
    font,
    "languagesystem DFLT dflt; languagesystem hani dflt; languagesystem hani ZHS;"
    "languagesystem kana dflt;"
    f"feature halt {{ {' '.join(rules)} }} halt;"
    f"feature locl {{ script hani; language ZHS; {' '.join(to_the_left)} }} locl;",
)
subset.save_font(font, output, options)
print(f"{len(names)} characters, {len(rules)} narrow signs")
