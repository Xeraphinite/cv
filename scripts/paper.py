# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow"]
# ///
"""Make the paper of the whole site: one tile for the day and one for the night.

    uv run scripts/paper.py [strength] [folder]

A clean, new sheet of drawing paper under soft light from the upper left. It has
a fine tooth and a few fibres. The day is a white without yellow, and there are
no folds, hollows or stains, so that it does not look old. All noise is periodic, so the
tile has no seams.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# The tile is shown at 512 px, so a phone gets sharp grain too.
SIZE, SHOWN = 1024, 512
DENSE = SIZE / SHOWN
# The middle of the sheet, and how far light and shadow go from it.
SHEETS = {"day": ((248.5, 248.5, 248), 3.5), "night": ((34, 32.5, 31), 2.5)}

rng = np.random.default_rng(28)


def band(shortest, longest):
    """Noise whose waves are between two lengths in CSS pixels."""
    waves = np.hypot(*np.meshgrid(np.fft.fftfreq(SIZE), np.fft.fftfreq(SIZE))) * DENSE
    low, high = 1 / longest, 1 / shortest
    keep = np.exp(-((np.maximum(waves, 1e-9) / high) ** 4)) * (
        1 - np.exp(-((waves / low) ** 4))
    )
    noise = np.fft.ifft2(np.fft.fft2(rng.normal(size=(SIZE, SIZE))) * keep).real
    return noise / noise.std()


def fibres(count, shortest, longest, width):
    """Thin, bent hairs of the pulp, which go on at the other side of the tile."""
    fine = 2
    sheet = Image.new("L", (SIZE * fine, SIZE * fine), 0)
    draw = ImageDraw.Draw(sheet)
    for _ in range(count):
        x, y = rng.uniform(0, SIZE, 2)
        turn = rng.uniform(0, 2 * np.pi)
        bend = rng.normal(0, 0.05)
        line = [(x, y)]
        for _ in range(int(rng.uniform(shortest, longest) * DENSE / 4)):
            bend += rng.normal(0, 0.03)
            turn += bend
            x, y = x + 4 * np.cos(turn), y + 4 * np.sin(turn)
            line.append((x, y))
        ink = int(rng.uniform(70, 255))
        for dx in (-SIZE, 0, SIZE):
            for dy in (-SIZE, 0, SIZE):
                draw.line(
                    [((px + dx) * fine, (py + dy) * fine) for px, py in line],
                    fill=ink,
                    width=round(width * DENSE * fine),
                    joint="curve",
                )
    small = sheet.resize((SIZE, SIZE), Image.LANCZOS)
    tiled = Image.new("L", (SIZE * 3, SIZE * 3))
    for i in range(9):
        tiled.paste(small, (i % 3 * SIZE, i // 3 * SIZE))
    soft = tiled.filter(ImageFilter.GaussianBlur(0.35 * DENSE))
    return np.asarray(soft.crop((SIZE, SIZE, 2 * SIZE, 2 * SIZE)), float) / 255


def lit(height):
    """How much light a slope gets from the upper left."""
    slope = (height - np.roll(height, (2, 2), (0, 1))) / 2
    return slope / slope.std()


def sheet():
    hairs = fibres(420, 8, 34, 0.7)
    relief = 0.8 * lit(band(1.8, 5)) + 0.24 * lit(band(5, 11))
    # The pulp is not equally thick everywhere.
    relief += 0.2 * band(10, 48)
    # A hair stands up a little: light above it, shadow below it.
    relief += 3.4 * (hairs - np.roll(hairs, (3, 3), (0, 1))) - 0.9 * hairs
    relief -= relief.mean()
    return np.clip(relief / relief.std(), -3.2, 3.2)


strength = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
folder = Path(sys.argv[2] if len(sys.argv) > 2 else "public/images")
relief = sheet()
for name, (middle, depth) in SHEETS.items():
    tone = np.array(middle) + relief[..., None] * depth * strength
    picture = Image.fromarray(np.clip(np.round(tone), 0, 255).astype("uint8"))
    path = folder / f"paper-{name}.webp"
    picture.save(path, quality=84, method=6)
    print(f"{path}: {path.stat().st_size / 1024:.0f} KB, {tone.mean():.1f} ± {tone.std():.1f}")
