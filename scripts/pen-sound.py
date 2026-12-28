# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Cuts the sound of the pen on the message wall out of a recording.

    uv run scripts/pen-sound.py 0220.mp3

The recording is "Marker (indelible marker)" by Joseph Sardin, CC0:
https://bigsoundbank.com/marker-indelible-marker-s0220.html

It holds single lines of a fibre pen on paper. Their even parts are put one after
another, and `lib/pen-sound.ts` takes short grains from any place of them. The
start of a line is the pen that comes down. Both go into a module as text: the
page asks for no sound file, which a download manager would take for a download.
"""

import base64
import sys
from pathlib import Path

import numpy as np
import soundfile
from scipy.signal import butter, resample_poly, sosfiltfilt

RATE = 24_000
LINES = [(3.2, 3.7), (4.0, 4.4), (4.8, 5.2), (5.95, 6.4), (6.8, 7.2), (30.6, 31.0), (31.35, 31.8), (32.1, 32.5), (1.0, 1.35), (10.0, 10.45)]
"""Seconds around each single line."""
LANDING = (17.095, 17.15)
"""Seconds of the pen that comes down."""
DEEPEST = 9
"""dB below the loudest place of a line where its even part ends."""
SEAM = 0.012


def level(sound: np.ndarray, rate: int, seconds: float) -> np.ndarray:
    window = np.hanning(int(rate * seconds))
    return np.sqrt(np.convolve(sound**2, window / window.sum(), "same"))


def even_part(sound: np.ndarray, rate: int) -> np.ndarray:
    """The middle of a line, with the slow swell of the hand taken out."""
    swell = level(sound, rate, 0.06)
    loud = np.flatnonzero(swell > swell.max() * 10 ** (-DEEPEST / 20))
    part, swell = sound[loud[0] : loud[-1]], swell[loud[0] : loud[-1]]
    return part / np.maximum(swell, swell.max() * 0.25)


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
    sound = sosfiltfilt(butter(2, 160, "highpass", fs=rate, output="sos"), sound)
    cut = lambda ends: sound[int(ends[0] * rate) : int(ends[1] * rate)]

    seam = int(SEAM * rate)
    rise = np.sin(np.linspace(0, np.pi / 2, seam))
    lines = np.zeros(0)
    for ends in LINES:
        part = even_part(cut(ends), rate)
        if len(lines):
            part[:seam] = part[:seam] * rise + lines[-seam:] * rise[::-1]
            lines = lines[:-seam]
        lines = np.concatenate([lines, part])
    lines = resample_poly(lines, RATE, rate)

    landing = resample_poly(cut(LANDING), RATE, rate)
    landing *= np.minimum(1, np.linspace(0, 30, len(landing))) * np.linspace(1, 0, len(landing)) ** 1.5

    out = Path(__file__).parent.parent / "lib" / "pen-sample.ts"
    out.write_text(
        "// Made by scripts/pen-sound.py from a recording by Joseph Sardin (CC0). Do not edit.\n"
        f"export const RATE = {RATE};\n"
        f'export const LINES =\n\t"{pack(lines, 4.5 * lines.std())}";\n'
        f'export const LANDING =\n\t"{pack(landing, np.abs(landing).max())}";\n',
        encoding="utf-8",
        newline="\n",
    )
    print(f"lines {len(lines) / RATE:.2f} s, landing {len(landing) / RATE:.3f} s, {out.stat().st_size / 1024:.0f} KB")


main()
