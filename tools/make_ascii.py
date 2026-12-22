#!/usr/bin/env python3
"""Turn a portrait photo into the ASCII art used by the hero animation.

Usage:
    python3 tools/make_ascii.py path/to/photo.jpg            # writes assets/hero-art.js
    python3 tools/make_ascii.py path/to/photo.jpg --preview out.png

The photo should have a plain backdrop. The script removes the backdrop
(anything close to the colour of the top corners), then maps brightness to
characters: dark areas become dots, bright areas become dense glyphs.
Needs Pillow and numpy:  pip install pillow numpy
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

RAMP = ".:-=+*#"          # sparse -> dense
COLS = 70                 # characters per row
CELL_W, CELL_H = 5.2, 7.0 # pixels per character on the 400px canvas
# brightness (0-1) where the ramp moves to the next character
STEPS = [0.15, 0.27, 0.40, 0.53, 0.64, 0.75]


def load(path, crop):
    img = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    w, h = img.size
    left, top, right, bottom = crop
    return img.crop((int(left * w), int(top * h), int(right * w), int(bottom * h)))


def backdrop_mask(img, tolerance):
    """True where the pixel belongs to the subject (not the backdrop)."""
    small = img.resize((img.width // 4, img.height // 4), Image.LANCZOS)
    hsv = np.asarray(small.convert("HSV"), dtype=np.float32)
    hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    # sample the backdrop colour from the top corners
    k = max(4, small.width // 12)
    corner = lambda a: np.concatenate([a[:k, :k].ravel(), a[:k, -k:].ravel()])
    bg_hue, bg_sat = float(np.median(corner(hue))), float(np.median(corner(sat)))
    diff = np.abs((hue - bg_hue + 180) % 360 - 180)
    is_bg = (diff < tolerance) & (sat > bg_sat * 0.8) & (val > 0.115)
    # only backdrop that touches the frame counts: this keeps blue-ish spots
    # inside the subject (eyes, highlights in dark hair) from turning into holes
    h, w = is_bg.shape
    seen = np.zeros_like(is_bg)
    stack = [(y, x) for y in range(h) for x in (0, w - 1) if is_bg[y, x]]
    stack += [(y, x) for x in range(w) for y in (0, h - 1) if is_bg[y, x]]
    while stack:
        y, x = stack.pop()
        if seen[y, x]:
            continue
        seen[y, x] = True
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and is_bg[ny, nx] and not seen[ny, nx]:
                stack.append((ny, nx))
    subject = Image.fromarray((~seen * 255).astype(np.uint8))
    subject = subject.filter(ImageFilter.MedianFilter(7))
    return subject.resize(img.size, Image.BILINEAR)


def to_ascii(img, mask, cols):
    rows = round(cols * CELL_W * img.height / img.width / CELL_H)
    gray = ImageOps.autocontrast(img.convert("L"), cutoff=0.5)
    gray = gray.filter(ImageFilter.UnsharpMask(radius=3, percent=60, threshold=2))
    g = np.asarray(gray.resize((cols, rows), Image.LANCZOS), dtype=np.float32) / 255
    m = np.asarray(mask.resize((cols, rows), Image.BOX), dtype=np.float32) / 255
    # thresholds between ramp steps (tuned so hair/clothes are dots and skin is dense)
    steps = STEPS
    lines = []
    for y in range(rows):
        line = ""
        for x in range(cols):
            if m[y, x] < 0.5:
                line += " "
            else:
                line += RAMP[int(np.searchsorted(steps, g[y, x]))]
        lines.append(line.rstrip())
    # trim empty rows top and bottom
    while lines and not lines[0].strip():
        lines.pop(0)
    while lines and not lines[-1].strip():
        lines.pop()
    return lines


def preview(lines, out):
    w = int(max(len(l) for l in lines) * CELL_W) + 40
    h = int(len(lines) * CELL_H) + 40
    scale = 2
    im = Image.new("RGB", (w * scale, h * scale), (10, 25, 47))
    d = ImageDraw.Draw(im)
    try:
        font = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", int(7.6 * scale))
    except OSError:
        font = ImageFont.load_default()
    for y, line in enumerate(lines):
        for x, ch in enumerate(line):
            if ch == " ":
                continue
            t = RAMP.index(ch) / (len(RAMP) - 1)
            a = 0.30 + 0.70 * t
            col = tuple(int(10 + (c - 10) * a) if i == 0 else int(b + (c - b) * a)
                        for i, (c, b) in enumerate(zip((100, 255, 218), (10, 25, 47))))
            d.text(((20 + x * CELL_W) * scale, (20 + y * CELL_H) * scale), ch, fill=col, font=font)
    im.save(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("photo")
    ap.add_argument("--cols", type=int, default=COLS)
    ap.add_argument("--crop", type=float, nargs=4, default=[0.0, 0.06, 1.0, 0.90],
                    metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"),
                    help="fraction of the photo to keep (0-1)")
    ap.add_argument("--tolerance", type=float, default=24, help="backdrop hue tolerance in degrees")
    ap.add_argument("--out", default=str(Path(__file__).resolve().parent.parent / "assets" / "hero-art.js"))
    ap.add_argument("--preview")
    args = ap.parse_args()

    img = load(args.photo, args.crop)
    mask = backdrop_mask(img, args.tolerance)
    lines = to_ascii(img, mask, args.cols)
    Path(args.out).write_text(
        "// Generated by tools/make_ascii.py. Each string is one row of the hero ASCII art.\n"
        "window.HERO_ART = " + json.dumps({"ramp": RAMP, "lines": lines}, indent=1) + ";\n")
    print(f"{len(lines)} rows x {max(len(l) for l in lines)} cols -> {args.out}")
    if args.preview:
        preview(lines, args.preview)


if __name__ == "__main__":
    main()
