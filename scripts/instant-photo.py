# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "opencv-python-headless", "onnxruntime"]
# ///
"""Make the instant photo from the owner's photograph.

An instant camera lights the near person with its flash and leaves the world
behind dark and soft. Two small models that run on this computer find the
person and the distances. The person only gets the tones of the film: never
change the face or the body. The print on the wrapping paper is taken away.

    uv run scripts/instant-photo.py [strength]     0 is soft, 1 is night
"""
import os
import sys
import urllib.request

import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AVATAR = os.path.join(ROOT, "public", "images", "avatar")
CACHE = os.environ.get("CV_MODELS") or os.path.join(ROOT, "node_modules", ".cache", "instant-photo")
STRENGTH = float(sys.argv[1]) if len(sys.argv) > 1 else 0.4
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(AVATAR, "portrait-instant.webp")
SIZE = (1030, 1000)  # the window of the print, see .cv-instant-image
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)
REMBG = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/"
MODELS = {
    "isnet": REMBG + "isnet-general-use.onnx",
    "human": REMBG + "u2net_human_seg.onnx",
    "depth": "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx",
}


def blur(x, s):
    return cv2.GaussianBlur(x, (0, 0), s)


def infer(rgb, name, size, mean, std):
    import onnxruntime

    path = os.path.join(CACHE, name + ".onnx")
    if not os.path.exists(path):
        os.makedirs(CACHE, exist_ok=True)
        urllib.request.urlretrieve(MODELS[name], path)
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = 6
    session = onnxruntime.InferenceSession(path, options, providers=["CPUExecutionProvider"])
    x = cv2.resize(rgb, size, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    x = ((x - np.float32(mean)) / np.float32(std)).transpose(2, 0, 1)[None]
    y = session.run(None, {session.get_inputs()[0].name: x})[0].squeeze()
    y = (y - y.min()) / (y.max() - y.min())
    return cv2.resize(y, rgb.shape[1::-1], interpolation=cv2.INTER_CUBIC).clip(0, 1)


def maps(rgb):
    """The person, and how near everything is."""
    saved = os.path.join(CACHE, "maps.npz")
    if os.path.exists(saved):
        m = np.load(saved)
        return m["person"].astype(np.float32), m["near"].astype(np.float32)
    seen = ((0.485, 0.456, 0.406), (0.229, 0.224, 0.225))
    person = np.maximum(
        infer(rgb, "isnet", (1024, 1024), (0.5,) * 3, (1,) * 3),
        infer(rgb, "human", (320, 320), *seen),
    )
    near = infer(rgb, "depth", (14 * 74, 14 * 52), *seen)
    np.savez_compressed(saved, person=person.astype(np.float16), near=near.astype(np.float16))
    return person, near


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


def smooth(x, low, high):
    t = ((x - low) / (high - low)).clip(0, 1)
    return t * t * (3 - 2 * t)


def grade(rgb, person, near, strength):
    at = lambda soft, flash, night: float(np.interp(strength, [0, 0.5, 1], [soft, flash, night]))
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    luma = lin @ LUMA

    # Stones and leaves that the models took for the shoulder and the hair.
    stone = np.zeros(SIZE[::-1], np.float32)
    cv2.fillPoly(stone, [np.array([(653, 322), (666, 320), (687, 334), (689, 360), (678, 356), (668, 346), (655, 342), (651, 334)])], 1)
    strands = np.zeros(SIZE[::-1], np.float32)
    cv2.fillPoly(strands, [np.array([(405, 345), (478, 278), (482, 300), (420, 345)])], 1)
    behind = np.maximum(blur(stone, 0.8), blur(strands, 1.2) * smooth(luma, 0.03, 0.10))
    a = blur(person, 1.0) * (1 - behind)

    # The rim of the person carries light of the leaves behind.
    inside = cv2.erode((a > 0.9).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32)
    reach = blur(inside, 5)
    inner = (blur(lin * inside[..., None], 5) / (reach[..., None] + 1e-4)) @ LUMA
    rim = cv2.dilate((a > 0.05).astype(np.float32), np.ones((5, 5))) - inside
    rim = blur(rim.clip(0, 1), 1.2) * (reach > 0.02)
    green = (lin[..., 1] - np.maximum(lin[..., 0], lin[..., 2])).clip(0, None)
    lin[..., 1] -= green * rim
    luma = lin @ LUMA
    lin *= (1 - ((luma - inner * 1.25) / (luma + 1e-4)).clip(0, 0.75) * rim * (1 - 0.5 * (a > 0.98)))[..., None]

    # The flash falls off with the square of the distance.
    where = float(np.median(near[a > 0.9]))
    ambient, falloff = at(0.34, 0.20, 0.10), at(0.24, 0.12, 0.05)
    light = ambient + (1 - ambient) * ((near + falloff) / (where + falloff)).clip(0, 1) ** 2
    light = blur(light, 2) * (1 - 0.3 * ((near - where) / (1 - where)).clip(0, 1)) * at(0.80, 0.60, 0.42)
    # White things so near to the flash keep their folds.
    shine = 1.14 * (1 - 0.30 * smooth(luma, 0.45, 1.0))
    light = light * (1 - a) + shine * a

    # The plastic lens is sharp for the person only.
    w = 1 - a
    far = (1.6 * (where - near) / where).clip(0, 1)[..., None] * w[..., None]
    fuzz = at(2.4, 3.0, 3.4)
    soft = [blur(lin * w[..., None], s) / (blur(w, s)[..., None] + 1e-4) for s in (fuzz, fuzz * 2.2)]
    back = lin * (1 - far) + ((1 - far) * soft[0] + far * soft[1]) * far
    back = np.where(behind[..., None] > 0.02, soft[1] * behind[..., None] + back * (1 - behind[..., None]), back)
    x = (lin * a[..., None] + back * w[..., None]) * light[..., None]

    # Behind the person the colours fade to a cold green.
    fade = w[..., None] * at(0.42, 0.60, 0.70)
    x = x * (1 - fade) + (x @ LUMA)[..., None] * np.float32([0.80, 1.0, 1.22]) * fade
    x = x + 0.30 * blur((x - 0.55).clip(0, None), 14)

    # The film: soft highlights, milky blue shadows, warm whites.
    x = 1.25 * x / (1 + 0.22 * x)
    v = np.where(x <= 0.0031308, x * 12.92, 1.055 * x.clip(1e-6, None) ** (1 / 2.4) - 0.055)
    y = (v @ np.float32([0.3, 0.59, 0.11]))[..., None]
    v = y + (v - y) * (0.86 + 0.08 * a[..., None])
    cool = at(0.04, 0.055, 0.07)
    lift, top = np.float32([0.085, 0.095, 0.095 + cool]), np.float32([0.985, 0.970, 0.945])
    v = lift + v.clip(0, 1) * (top - lift)
    v += (1 - y).clip(0, 1) ** 2 * np.float32([-0.008, 0, 0.018]) * (cool / 0.05)
    yy, xx = np.mgrid[0 : SIZE[1], 0 : SIZE[0]].astype(np.float32)
    v *= (1 - 0.55 * (np.hypot((xx / SIZE[0] - 0.5) * 1.05, yy / SIZE[1] - 0.47) - 0.38).clip(0, None))[..., None]
    grain = np.random.default_rng(1).normal(0, 1, SIZE[::-1]).astype(np.float32)
    v += (blur(grain, 0.8) * 0.02)[..., None]
    return (v.clip(0, 1) * 255 + 0.5).astype(np.uint8)


photo = cv2.imread(os.path.join(AVATAR, "portrait-original.jpg"))
height, width = photo.shape[:2]
person, near = maps(photo[..., ::-1])
left = round(0.47 * (width - height * 1.03))
fit = lambda x: cv2.resize(x[:, left : left + round(height * 1.03)], SIZE, interpolation=cv2.INTER_AREA)
rgb = fit(plain_paper(photo))[..., ::-1].astype(np.float32) / 255
result = grade(rgb, fit(person), fit(near), STRENGTH)
cv2.imwrite(OUT, result[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
print("photo", STRENGTH, os.path.getsize(OUT), "bytes")
