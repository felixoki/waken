import os
import sys
from PIL import Image

src, out, frames, drift = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
text = Image.open(src).convert("RGBA")
pad = int(abs(drift)) + 2
os.makedirs(out, exist_ok=True)
for f in range(frames):
    dx = drift * f / max(1, frames - 1)
    shift = dx if drift >= 0 else dx + abs(drift)
    canvas = Image.new("RGBA", (text.width + pad, text.height), (0, 0, 0, 0))
    moved = text.transform(canvas.size, Image.AFFINE, (1, 0, -shift, 0, 1, 0), resample=Image.BILINEAR)
    moved.save(f"{out}/{f:05d}.png")
