import base64
import io

from PIL import Image

TARGETS = [
    ("desktop", "public/glow.webp", (40, 30)),
    ("mobile", "public/glow-mobile.webp", (26, 45)),
]

for name, source, size in TARGETS:
    small = Image.open(source).convert("RGB").resize(size, Image.LANCZOS)
    buffer = io.BytesIO()
    small.save(buffer, format="WEBP", lossless=True, quality=100, method=6)
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    print(f"{name} ({size[0]}x{size[1]}, {len(encoded)} bytes base64):")
    print(f"url('data:image/webp;base64,{encoded}')")
