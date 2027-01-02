#!/usr/bin/env python3
"""Chroma-key, despill, tight-crop, and pack the 13 newly generated 2.5D AR masks into ./masks/*.webp."""
import glob
import os
import numpy as np
from PIL import Image

RAW_DIR = "/Users/jcannot/.gemini/antigravity/brain/246b9991-e985-4536-9478-f345f2277391"
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "masks")
os.makedirs(OUT_DIR, exist_ok=True)

SPECS = {
    "cat":     ("mask_raw_cat_*.jpg",     "green",   0.22, 0.56, 0.10),
    "bunny":   ("mask_raw_bunny_*.jpg",   "green",   0.22, 0.56, 0.10),
    "fox":     ("mask_raw_fox_*.jpg",     "green",   0.22, 0.56, 0.10),
    "dino":    ("mask_raw_dino_*.jpg",    "magenta", 0.24, 0.56, 0.08),
    "visor":   ("mask_raw_visor_*.jpg",   "green",   0.22, 0.56, 0.10),
    "cyber":   ("mask_raw_cyber_*.jpg",   "green",   0.22, 0.56, 0.10),
    "robot":   ("mask_raw_robot_*.jpg",   "green",   0.22, 0.56, 0.10),
    "crown":   ("mask_raw_crown_*.jpg",   "green",   0.22, 0.56, 0.10),
    "galaxy":  ("mask_raw_galaxy_*.jpg",  "green",   0.22, 0.56, 0.10),
    "wizard":  ("mask_raw_wizard_*.jpg",  "green",   0.22, 0.56, 0.10),
    "unicorn": ("mask_raw_unicorn_*.jpg", "green",   0.22, 0.56, 0.10),
    "party":   ("mask_raw_party_*.jpg",   "green",   0.22, 0.56, 0.10),
    "phoenix": ("mask_raw_phoenix_*.jpg", "green",   0.22, 0.56, 0.10),
    # Also ready automatically once the final 3 are generated:
    "shades":  ("mask_raw_shades_*.jpg",  "green",   0.22, 0.56, 0.10),
    "pirate":  ("mask_raw_pirate_*.jpg",  "green",   0.22, 0.56, 0.10),
    "legend":  ("mask_raw_legend_*.jpg",  "green",   0.22, 0.56, 0.10),
}

def chroma_key(img, key, low, high, cap):
    arr = np.array(img.convert("RGBA"), dtype=np.float32) / 255.0
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    if key == "green":
        rb_max = np.maximum(r, b)
        ex = g - rb_max
        alpha = 1.0 - np.clip((ex - low) / (high - low), 0.0, 1.0)
        g_clean = np.where(ex > cap, rb_max + np.minimum(ex, cap), g)
        arr[..., 1] = np.where(alpha < 0.995, g_clean, g)
    else:
        rb_min = np.minimum(r, b)
        ex = rb_min - g
        alpha = 1.0 - np.clip((ex - low) / (high - low), 0.0, 1.0)
        fringe = (alpha < 0.995) & (ex > cap)
        pull = np.maximum(0.0, ex - cap)
        arr[..., 0] = np.where(fringe, np.maximum(0.0, r - pull), r)
        arr[..., 2] = np.where(fringe, np.maximum(0.0, b - pull), b)

    alpha = np.where(alpha < 0.03, 0.0, alpha)
    arr[..., 3] = alpha
    out = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8))
    bbox = out.getbbox()
    if bbox:
        cropped = out.crop(bbox)
        cw, ch = cropped.size
        side = int(max(cw, ch) * 1.06)
        sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        sq.paste(cropped, ((side - cw) // 2, (side - ch) // 2))
        out = sq
    return out.resize((512, 512), Image.LANCZOS)

packed = 0
for mid, (pat, key, low, high, cap) in SPECS.items():
    matches = sorted(glob.glob(os.path.join(RAW_DIR, pat)))
    if not matches:
        continue
    cut = chroma_key(Image.open(matches[-1]), key, low, high, cap)
    dest = os.path.join(OUT_DIR, f"{mid}.webp")
    cut.save(dest, "WEBP", quality=88, method=6)
    packed += 1
    print(f"Packed {mid:10s} -> {dest} ({os.path.getsize(dest)//1024} KB)")

print(f"\nDone! Packed {packed} masks into {OUT_DIR}")
