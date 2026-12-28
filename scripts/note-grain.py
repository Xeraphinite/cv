# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow"]
# ///
"""Make the rough paper of the notes, and what it does to the ink on them.

    uv run scripts/note-grain.py [folder]

The notes are of a rougher sheet than the page: uncoated, with short fibres and
small lumps of pulp. `note-grain` is its light and shadow around a middle grey, for
`background-blend-mode: hard-light` on any colour of paper.
`note-ink` is a mask for the writing: where the tooth of the paper stands up, a
pen leaves gaps. All noise is periodic, so the tiles have no seams.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

# The tiles are shown at 200 px, so a phone gets sharp grain too.
SIZE, SHOWN = 320, 200
DENSE = SIZE / SHOWN
rng = np.random.default_rng(91)


def band(shortest, longest, lean=1.0):
    """Noise whose waves are between two lengths in CSS pixels. `lean` stretches it sideways."""
    x, y = np.meshgrid(np.fft.fftfreq(SIZE), np.fft.fftfreq(SIZE))
    waves = np.hypot(x * lean, y) * DENSE
    keep = np.exp(-((waves * shortest) ** 4)) * (1 - np.exp(-((waves * longest) ** 4)))
    noise = np.fft.ifft2(np.fft.fft2(rng.normal(size=(SIZE, SIZE))) * keep).real
    return noise / noise.std()


def save(picture, name, **quality):
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "public/images") / f"{name}.webp"
    picture = np.clip(np.round(picture), 0, 255).astype("uint8")
    Image.fromarray(picture).save(path, method=6, **quality)
    print(f"{path}: {path.stat().st_size / 1024:.0f} KB")


tooth = band(1.3, 2.6) + 0.35 * band(1.4, 5, 0.3) + 0.35 * band(1.4, 5, 3.2)
height = tooth + 0.3 * band(3, 8)
slope = height - np.roll(height, (1, 1), (0, 1))
light = slope / slope.std() + 0.3 * band(6, 40)

# Paper is white already, so only its shadows are seen by day, and by night its light.
grain = 124 + 4.5 * np.clip(light, -3, 3)
save(np.repeat(grain[..., None], 3, axis=2), "note-grain", quality=88)

# Most of the ink holds. A few places stay bare, and the rest is uneven.
dry = 0.8 * tooth / tooth.std() + 0.5 * band(3, 12)
mask = np.zeros((SIZE, SIZE, 4))
mask[..., 3] = 255 * (1 - 0.5 * np.clip((dry - 0.8) / 1.1, 0, 1) - 0.08 * np.clip(dry + 0.5, 0, 1))
save(np.round(mask / 32) * 32, "note-ink", lossless=True)
