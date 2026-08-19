import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

# Canvas. Height needs enough margin above/below the shape for the blur to
# fully decay to flat background before hitting the canvas edge — 600px
# height (112px margin) was too tight against a sigma=33 blur (reaches
# ~130px+), leaving real residual signal at row 0/719. Against the flat
# CSS background placed under the image, that residual reads as a hard
# cutoff: a literal visible rectangle boundary at the image's own edge.
# Width already had generous margin (255px) so didn't need widening.
#
# This image is desktop/tablet specifically — cover-cropped into a
# fixed-aspect-ratio box anchored to .card (see index.css). A square
# variant was tried at one point to get symmetric crop behavior across
# the card's whole aspect-ratio range (~0.65 mobile to ~1.2 desktop), but
# it made the desktop/tablet glow both weaker overall and asymmetric in
# the *other* direction (strong top/bottom, weak sides) — reverted.
# Sharing this same image with mobile (cropping it into mobile's own
# tall/narrow box) was also tried, to keep every breakpoint visually
# consistent by construction — but this shape is a wide, skewed
# parallelogram, and cropping that into a box much taller than wide only
# ever shows an intense slice through its saturated middle, never its
# rounded-rect edges, no matter the crop ratio. Mobile has its own
# dedicated canvas instead (generate-glow-mobile.py) — same colors/blur/
# dithering parameters as here, just its own shape sized to fit a narrow
# card without cropping.
W, H = 960, 720

BG = np.array([0x0d, 0x0d, 0x10], dtype=np.float64)
VIOLET = np.array([0xa8, 0x55, 0xf7], dtype=np.float64)
BLUE = np.array([0x3b, 0x82, 0xf6], dtype=np.float64)

cx, cy = W / 2, H / 2

# Shape footprint, scaled from the CSS version (630x530 in a ~1300px
# viewport) to this canvas's width.
shape_w, shape_h = 450, 375
skew_deg = 10.0
skew = np.tan(np.radians(skew_deg))

yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
# Undo the skew to get shape-local coordinates (inverse of CSS skewX,
# which shifts by y*tan(a) relative to the box's own center).
x_local = (xx - cx) - (yy - cy) * skew
y_local = yy - cy

# Hard-edged rounded-rect mask (signed-distance field, ~1px antialiasing
# only at the true boundary) — NOT a soft falloff from the center. The
# earlier version normalized distance across the whole half-width, which
# made the "shape" a gradient blob peaking at the center before blur even
# ran, melting the two end colors into one smudge instead of leaving
# recognizable solid-color regions for the blur to diffuse outward from.
half_w, half_h = shape_w / 2, shape_h / 2
corner_radius = 40
dx = np.abs(x_local) - (half_w - corner_radius)
dy = np.abs(y_local) - (half_h - corner_radius)
dx = np.maximum(dx, 0)
dy = np.maximum(dy, 0)
sdf = np.sqrt(dx**2 + dy**2) - corner_radius
mask = np.clip(0.5 - sdf, 0.0, 1.0)

# CSS linear-gradient(110deg, violet, blue): 0deg points up, angle grows
# clockwise, so 110deg direction vector is (sin(110deg), -cos(110deg)).
angle = np.radians(110.0)
dir_x, dir_y = np.sin(angle), -np.cos(angle)
proj = x_local * dir_x + y_local * dir_y
extent = half_w * abs(dir_x) + half_h * abs(dir_y)
t = np.clip((proj + extent) / (2 * extent), 0.0, 1.0)[..., None]
shape_color = VIOLET * (1 - t) + BLUE * t

opacity = 0.8
alpha = (mask * opacity)[..., None]
composite = BG * (1 - alpha) + shape_color * alpha

# Blur in true float64 precision, not through an 8-bit intermediate —
# quantizing to uint8 before blurring is exactly the kind of premature
# rounding that produces banding in the first place. PIL's GaussianBlur
# doesn't accept float-mode images, so this uses scipy directly on the
# float array (sigma, not PIL's "radius", but comparable in practice).
BLUR_SIGMA = 33
arr = gaussian_filter(composite, sigma=(BLUR_SIGMA, BLUR_SIGMA, 0))

# Single quantization to 8-bit, with dither noise added first so the
# rounding error is randomized instead of forming visible steps.
#
# Dither amplitude is tapered to zero as pixels approach flat background:
# applied at full strength even where the blur has already decayed to
# ~nothing, uniform dither would still randomly nudge those pixels ±1 unit
# per pixel — no systematic bias, but a faint grain right at the image's
# outer edge that the flat CSS background behind it doesn't have, still
# reading as a seam. Ramping dither to 0 as the signal itself approaches 0
# keeps the far edge a clean, deterministic match to BG.
deviation = np.abs(arr - BG).max(axis=-1, keepdims=True)
dither_strength = np.clip(deviation / 2.0, 0.0, 1.0)
rng = np.random.default_rng(0)
noise = rng.uniform(-0.5, 0.5, size=arr.shape) * dither_strength
arr = np.round(np.clip(arr + noise, 0, 255)).astype(np.uint8)
final = Image.fromarray(arr, mode="RGB")

out_path = "public/glow.webp"
final.save(out_path, format="WEBP", lossless=True, quality=100, method=6)

import os
print("size:", os.path.getsize(out_path), "bytes")

# Requires numpy, scipy, and Pillow (not runtime deps of the app —
# install into a throwaway venv to regenerate: python3 -m venv /tmp/venv
# && /tmp/venv/bin/pip install numpy scipy pillow
# && /tmp/venv/bin/python3 scripts/generate-glow.py, run from app/).
