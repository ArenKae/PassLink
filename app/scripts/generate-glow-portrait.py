import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

# Portrait needs its own canvas/shape, not just a different background-size
# for glow.webp. The measured-card-ratio version (342x527 -> 0.649,
# +20px/side) was flattened per feedback at the time (toward desktop's
# own 0.83 shape ratio), then bumped taller twice more once it turned out
# that comparison had been made against the short crypto-unsupported
# error card, not the real (taller) create-form card. Landed back close
# to the originally *measured* 0.649 card ratio after all — confirmed
# directly ("la carte principale est vraiment plus haute que large").
shape_w, shape_h = 400, 616

BG = np.array([0x0d, 0x0d, 0x10], dtype=np.float64)
VIOLET = np.array([0xa8, 0x55, 0xf7], dtype=np.float64)
BLUE = np.array([0x3b, 0x82, 0xf6], dtype=np.float64)

# Margin sized for BLUR_SIGMA's ~130px decay reach (see generate-glow.py
# for why too little of this causes a visible rectangle-boundary bug).
MARGIN = 140
W, H = shape_w + 2 * MARGIN, shape_h + 2 * MARGIN
cx, cy = W / 2, H / 2

# Same shift-to-width proportion as desktop's lean (~14.7%), not
# desktop's raw 10deg angle — reusing the raw angle on a taller shape is
# what turned into an aggressive diagonal streak in an earlier version.
skew_deg = 5.45
skew = np.tan(np.radians(skew_deg))

yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
x_local = (xx - cx) - (yy - cy) * skew
y_local = yy - cy

half_w, half_h = shape_w / 2, shape_h / 2
corner_radius = 35
dx = np.abs(x_local) - (half_w - corner_radius)
dy = np.abs(y_local) - (half_h - corner_radius)
dx = np.maximum(dx, 0)
dy = np.maximum(dy, 0)
sdf = np.sqrt(dx**2 + dy**2) - corner_radius
mask = np.clip(0.5 - sdf, 0.0, 1.0)

angle = np.radians(110.0)
dir_x, dir_y = np.sin(angle), -np.cos(angle)
proj = x_local * dir_x + y_local * dir_y
extent = half_w * abs(dir_x) + half_h * abs(dir_y)
t = np.clip((proj + extent) / (2 * extent), 0.0, 1.0)[..., None]
shape_color = VIOLET * (1 - t) + BLUE * t

opacity = 0.8
alpha = (mask * opacity)[..., None]
composite = BG * (1 - alpha) + shape_color * alpha

BLUR_SIGMA = 33
arr = gaussian_filter(composite, sigma=(BLUR_SIGMA, BLUR_SIGMA, 0))

deviation = np.abs(arr - BG).max(axis=-1, keepdims=True)
dither_strength = np.clip(deviation / 2.0, 0.0, 1.0)
rng = np.random.default_rng(0)
noise = rng.uniform(-0.5, 0.5, size=arr.shape) * dither_strength
arr = np.round(np.clip(arr + noise, 0, 255)).astype(np.uint8)
final = Image.fromarray(arr, mode="RGB")

out_path = "public/glow-portrait.webp"
final.save(out_path, format="WEBP", lossless=True, quality=100, method=6)

import os
print("size:", os.path.getsize(out_path), "bytes", "canvas:", W, H)
print("corners:", tuple(int(v) for v in arr[2, 2]), tuple(int(v) for v in arr[2, W - 3]),
      tuple(int(v) for v in arr[H - 3, 2]), tuple(int(v) for v in arr[H - 3, W - 3]))
