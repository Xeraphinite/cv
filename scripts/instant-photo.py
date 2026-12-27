# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "opencv-python-headless"]
# ///
"""Make the instant photo from the owner's photograph, with colour grading only.

Every pixel gets the same recipe, as with the sliders of a photo editor. Never
use a mask of the person, a light that depends on the place, or a blur of the
background: the owner saw all three at once and found them fake. The greens
sink and fade, so the person stands out by colour. The one retouch takes the
print off the wrapping paper.

    uv run scripts/instant-photo.py
"""
import os

import cv2
import numpy as np

AVATAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "images", "avatar")
SIZE = (1030, 1000)  # the window of the print, see .cv-instant-image
MIXER = (0.42, 0.16, 0.42)  # how much red, green and blue make the light
SATURATION = 0.60
GREEN_SATURATION = 0.30  # of what is left
GREEN_DARKER = 0.32
CLARITY = 0.74
COOL = 3.6
CURVE = [(0, 0.085), (0.25, 0.25), (0.5, 0.52), (0.75, 0.78), (0.92, 0.92), (1, 0.97)]


def blur(x, s):
    return cv2.GaussianBlur(x, (0, 0), s)


def plain_paper(im):
    """Takes the print off the white sheet in the bouquet."""
    sheet = np.array([(900, 822), (928, 800), (990, 800), (1050, 766), (1130, 730), (1176, 684), (1204, 710), (1206, 752), (1152, 782), (1100, 814), (1050, 844), (1000, 852), (946, 864), (916, 852)])
    zone = np.zeros(im.shape[:2], np.uint8)
    cv2.fillPoly(zone, [sheet], 255)
    disc = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    dark = cv2.morphologyEx(blur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), 1), cv2.MORPH_BLACKHAT, disc(31))
    grey = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)[..., 1] < 110
    ink = cv2.dilate(((dark > 16) & (zone > 0) & grey).astype(np.uint8) * 255, disc(7)) & zone
    clean = cv2.inpaint(im, ink, 7, cv2.INPAINT_TELEA)
    k = blur(ink, 2)[..., None] / 255.0
    return (clean * (1 - k) + blur(clean, 3) * k).clip(0, 255).astype(np.uint8)


def curve(t):
    """A smooth line through the points of the curve."""
    x, y = np.float32(list(zip(*CURVE)))
    h = np.diff(x)
    d = np.diff(y) / h
    k = np.concatenate([d[:1], 2 / (1 / d[:-1] + 1 / d[1:]), d[-1:]])
    t = t.clip(x[0], x[-1])
    i = np.clip(np.searchsorted(x, t) - 1, 0, len(x) - 2)
    u = (t - x[i]) / h[i]
    v = (1 + 2 * u) * (1 - u) ** 2 * y[i] + u * (1 - u) ** 2 * h[i] * k[i]
    return (v + u * u * (3 - 2 * u) * y[i + 1] + u * u * (u - 1) * h[i] * k[i + 1]).astype(np.float32)


def grade(rgb):
    before = rgb @ np.float32([0.299, 0.587, 0.114])
    mixed = (rgb @ np.float32(MIXER)).clip(0, 1)
    rgb = (rgb * ((mixed + 0.03) / (before + 0.03))[..., None]).clip(0, 1)
    lab = cv2.cvtColor(rgb.astype(np.float32), cv2.COLOR_RGB2LAB)
    light, a, b = lab[..., 0] / 100, lab[..., 1], lab[..., 2]
    light = light + (CLARITY - 1) * (light - blur(light, 30))
    # Green, but not the yellow of the flowers and the paper.
    green = 1 / (1 + np.exp((a + 0.28 * np.abs(b) + 2.5) / 2.6))
    light = curve(light * (1 - GREEN_DARKER * green))
    # Loud colours give way first.
    colour = SATURATION * (1 - (1 - GREEN_SATURATION) * green) * 1.08 / (1 + (np.hypot(a, b) / 78) ** 2)
    lab[..., 0] = 100 * light
    lab[..., 1] = a * colour + 1.4 * (1 - light)
    lab[..., 2] = np.where(b > 0, b * 0.62, b) * colour - COOL * (1 - 0.4 * light)
    out = blur(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0.7)
    grain = np.random.default_rng(1).normal(0, 1, light.shape).astype(np.float32)
    out += (blur(grain, 0.9) * 0.014)[..., None]
    return (out.clip(0, 1) * 255 + 0.5).astype(np.uint8)


photo = plain_paper(cv2.imread(os.path.join(AVATAR, "portrait-original.jpg")))
height, width = photo.shape[:2]
left = round(0.47 * (width - height * 1.03))
photo = cv2.resize(photo[:, left : left + round(height * 1.03)], SIZE, interpolation=cv2.INTER_AREA)
result = grade(photo[..., ::-1].astype(np.float32) / 255)
path = os.path.join(AVATAR, "portrait-instant.webp")
cv2.imwrite(path, result[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
print("photo", os.path.getsize(path), "bytes")
