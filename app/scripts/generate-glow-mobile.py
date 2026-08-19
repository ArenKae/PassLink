import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

# Mobile-native canvas — NOT a crop of glow.webp. Cover-cropping the
# desktop image (a wide, skewed parallelogram, 450x375 in a 960x720
# canvas) into mobile's tall/narrow box only ever showed an intense
# vertical slice through the shape's middle: the shape's own top/bottom
# extent is far shorter than the box's height, so the crop never reaches
# far enough vertically to show anything but the saturated center,
# while horizontally it's zoomed deep into the shape's width. No fixed
# aspect ratio for that box could fix it — the shape's own proportions
# are simply wrong for a narrow card. This canvas matches the mobile
# glow box's own aspect ratio (542:937) directly, no cropping needed.
W, H = 542, 937

BG = np.array([0x0d, 0x0d, 0x10], dtype=np.float64)
VIOLET = np.array([0xa8, 0x55, 0xf7], dtype=np.float64)
BLUE = np.array([0x3b, 0x82, 0xf6], dtype=np.float64)

cx, cy = W / 2, H / 2

# Shape footprint proportioned like the desktop shape relative to ITS
# canvas (450/960=0.47 width, 375/720=0.52 height) — same relative
# "rounded rect sitting inside its glow box" read, just scaled to this
# canvas instead of stretched/cropped from the desktop one.
shape_w, shape_h = 255, 487
# Near-rectangle, unlike desktop's more pronounced parallelogram lean —
# an early version had no skew at all ("c'est un rectangle"), but a
# small amount was added back by hand afterward for a closer match to
# the desired look. Keep this modest: skew on a shape this narrow
# relative to its height reads as a diagonal streak rather than a lean
# well before it would on desktop's wider shape.
skew_deg = 9.0
skew = np.tan(np.radians(skew_deg))

yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
x_local = (xx - cx) - (yy - cy) * skew
y_local = yy - cy

# Hard-edged rounded-rect mask (signed-distance field) — see
# generate-glow.py for why this isn't a soft radial falloff instead.
half_w, half_h = shape_w / 2, shape_h / 2
corner_radius = 23
dx = np.abs(x_local) - (half_w - corner_radius)
dy = np.abs(y_local) - (half_h - corner_radius)
dx = np.maximum(dx, 0)
dy = np.maximum(dy, 0)
sdf = np.sqrt(dx**2 + dy**2) - corner_radius
mask = np.clip(0.5 - sdf, 0.0, 1.0)

# Same 110deg violet->blue gradient direction as desktop.
angle = np.radians(110.0)
dir_x, dir_y = np.sin(angle), -np.cos(angle)
proj = x_local * dir_x + y_local * dir_y
extent = half_w * abs(dir_x) + half_h * abs(dir_y)
t = np.clip((proj + extent) / (2 * extent), 0.0, 1.0)[..., None]
shape_color = VIOLET * (1 - t) + BLUE * t

opacity = 0.8
alpha = (mask * opacity)[..., None]
composite = BG * (1 - alpha) + shape_color * alpha

# Same BLUR_SIGMA as desktop — margins here (143.5px horizontal, 225px
# vertical) both clear its ~130px decay reach comfortably (see
# generate-glow.py for why too little margin causes a visible
# rectangle-boundary bug).
BLUR_SIGMA = 33
arr = gaussian_filter(composite, sigma=(BLUR_SIGMA, BLUR_SIGMA, 0))

# Same tapered-dither-before-quantize approach as desktop — see
# generate-glow.py for the full reasoning.
deviation = np.abs(arr - BG).max(axis=-1, keepdims=True)
dither_strength = np.clip(deviation / 2.0, 0.0, 1.0)
rng = np.random.default_rng(0)
noise = rng.uniform(-0.5, 0.5, size=arr.shape) * dither_strength
arr = np.round(np.clip(arr + noise, 0, 255)).astype(np.uint8)
final = Image.fromarray(arr, mode="RGB")

out_path = "public/glow-mobile.webp"
final.save(out_path, format="WEBP", lossless=True, quality=100, method=6)

import os
print("size:", os.path.getsize(out_path), "bytes")
print("corners:", tuple(int(v) for v in arr[2, 2]), tuple(int(v) for v in arr[2, W - 3]),
      tuple(int(v) for v in arr[H - 3, 2]), tuple(int(v) for v in arr[H - 3, W - 3]))

# Requires numpy, scipy, and Pillow (not runtime deps of the app —
# install into a throwaway venv to regenerate: python3 -m venv /tmp/venv
# && /tmp/venv/bin/pip install numpy scipy pillow
# && /tmp/venv/bin/python3 scripts/generate-glow-mobile.py, run from app/).
