# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Cuts the sound of the pencil on the message wall out of a recording.

    uv run scripts/pencil.py 0221.mp3

The recording is "Pencil #1" by Joseph Sardin, CC0:
https://bigsoundbank.com/pencil-s0221.html

It holds one long line without a break. That line becomes a loop of even
loudness, so that the hand of the visitor can give it its own. The start of
another line is the pencil that comes down. Both go into a module as text: the
page asks for no sound file, which a download manager would take for a download.
"""

import base64
import sys
from pathlib import Path

import numpy as np
import soundfile
from scipy.signal import butter, resample_poly, sosfiltfilt

RATE = 24_000
LINE = (25.36, 26.42)
"""Seconds of the long line."""
LANDING = (24.032, 24.074)
"""Seconds of the pencil that comes down."""
SEAM = 0.12
"""Seconds in which the end of the loop fades into its start."""


def even(sound: np.ndarray, rate: int) -> np.ndarray:
    """Takes out the slow swell of the hand, and leaves the grain of the paper."""
    window = np.hanning(int(rate * 0.09))
    level = np.sqrt(np.convolve(sound**2, window / window.sum(), "same"))
    return sound / np.maximum(level, level.max() * 0.2)


def pack(sound: np.ndarray, peak: float) -> str:
    """8 bits on a curve (mu-law), as in a telephone: enough for noise."""
    sound = np.clip(sound / peak, -1, 1)
    curved = np.sign(sound) * np.log1p(255 * np.abs(sound)) / np.log(256)
    return base64.b64encode(np.round(curved * 127 + 128).astype("u1").tobytes()).decode()


def main() -> None:
    sound, rate = soundfile.read(sys.argv[1])
    if sound.ndim > 1:
        sound = sound.mean(axis=1)
    # Below this is only the table.
    sound = sosfiltfilt(butter(2, 110, "highpass", fs=rate, output="sos"), sound)
    part = lambda ends: sound[int(ends[0] * rate) : int(ends[1] * rate)]

    line = even(part(LINE), rate)
    seam = int(SEAM * rate)
    fade = np.sin(np.linspace(0, np.pi / 2, seam))
    line[:seam] = line[:seam] * fade + line[-seam:] * fade[::-1]
    line = line[:-seam]
    # The loop goes round, so the filter of the new rate must see round it too.
    line = resample_poly(np.tile(line, 3), RATE, rate)
    line = line[len(line) // 3 : 2 * len(line) // 3]

    landing = resample_poly(part(LANDING), RATE, rate)
    landing *= np.minimum(1, np.linspace(0, 40, len(landing))) * np.linspace(1, 0, len(landing)) ** 1.5

    line_peak = 4.5 * line.std()
    out = Path(__file__).parent.parent / "lib" / "pencil-sample.ts"
    out.write_text(
        "// Made by scripts/pencil.py from a recording by Joseph Sardin (CC0). Do not edit.\n"
        f"export const RATE = {RATE};\n"
        f'export const LINE =\n\t"{pack(line, line_peak)}";\n'
        f'export const LANDING =\n\t"{pack(landing, np.abs(landing).max())}";\n',
        encoding="utf-8",
        newline="\n",
    )
    print(f"line {len(line) / RATE:.2f} s, landing {len(landing) / RATE:.3f} s, {out.stat().st_size / 1024:.0f} KB")


main()
