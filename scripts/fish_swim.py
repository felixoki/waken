import math
import re
import sys
from PIL import Image

SRC = "client/public/assets/sprites/items.png"
OUT = "client/public/assets/sprites/fish_swim.png"
PREVIEW = "previews/audit/S3.13"
SIZE = 32
COLUMNS = 8

CONFIG = "server/src/configs/fish.ts"

SHAPE = {
    "perch": {"col": 8, "amp": 1.8, "wave": 1.1},
    "carp": {"col": 2, "amp": 2.2, "wave": 0.8},
    "pike": {"col": 11, "amp": 1.6, "wave": 1.4},
    "cavefish": {"col": 5, "amp": 1.8, "wave": 1.0},
    "tench": {"col": 14, "amp": 2.0, "wave": 0.7},
}


def fish():
    text = open(CONFIG).read()
    found = re.findall(r"\[FishName\.(\w+)\]: \{.*?swim: \{ row: (\d+), frames: (\d+), ms: (\d+) \}", text, re.S)
    names = {n.lower() for n, *_ in found}
    if names != set(SHAPE):
        sys.exit(f"fish.ts swim entries {sorted(names)} != SHAPE {sorted(SHAPE)}")
    rows = sorted((int(r), n.lower(), int(f), int(ms)) for n, r, f, ms in found)
    if [r for r, *_ in rows] != list(range(len(rows))):
        sys.exit("fish.ts swim rows must be 0..n-1")
    for _, _, f, _ in rows:
        if f > COLUMNS:
            sys.exit(f"swim frames {f} > {COLUMNS} columns")
    return [(n, {**SHAPE[n], "frames": f, "ms": ms}) for _, n, f, ms in rows]


def axis(img):
    pts = [(x, y) for y in range(img.height) for x in range(img.width) if img.getpixel((x, y))[3] == 255]
    n = len(pts)
    mx = sum(p[0] for p in pts) / n
    my = sum(p[1] for p in pts) / n
    sxx = sum((p[0] - mx) ** 2 for p in pts) / n
    syy = sum((p[1] - my) ** 2 for p in pts) / n
    sxy = sum((p[0] - mx) * (p[1] - my) for p in pts) / n
    ang = 0.5 * math.atan2(2 * sxy, sxx - syy)
    ang = round(ang / (math.pi / 4)) * (math.pi / 4)
    ax, ay = round(math.cos(ang), 6), round(math.sin(ang), 6)
    if ax + ay < 0:
        ax, ay = -ax, -ay
    proj = [(p[0] - mx) * ax + (p[1] - my) * ay for p in pts]
    return mx, my, ax, ay, min(proj), max(proj)


def frame(img, f, cfg):
    mx, my, ax, ay, lo, hi = axis(img)
    nx, ny = -ay, ax
    m = max(abs(nx), abs(ny))
    phase = 2 * math.pi * f / cfg["frames"]
    out = Image.new("RGBA", img.size)
    for y in range(img.height):
        for x in range(img.width):
            s = ((x - mx) * ax + (y - my) * ay - lo) / (hi - lo)
            s = min(max(s, 0.0), 1.0)
            env = 0.25 + 0.75 * s * s
            k = round(cfg["amp"] * env * math.sin(phase - cfg["wave"] * math.pi * s))
            sx = x - round(k * nx / m)
            sy = y - round(k * ny / m)
            if 0 <= sx < img.width and 0 <= sy < img.height:
                out.putpixel((x, y), img.getpixel((sx, sy)))
    return clean(out)


def clean(img):
    img = prune(img, lambda a: a == 255)
    return prune(img, lambda a: 0 < a < 255)


def prune(img, keep):
    w, h = img.size
    seen = set()
    out = img.copy()
    for y in range(h):
        for x in range(w):
            if (x, y) in seen or not keep(img.getpixel((x, y))[3]):
                continue
            stack = [(x, y)]
            comp = []
            seen.add((x, y))
            while stack:
                cx, cy = stack.pop()
                comp.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        px, py = cx + dx, cy + dy
                        if 0 <= px < w and 0 <= py < h and (px, py) not in seen and keep(img.getpixel((px, py))[3]):
                            seen.add((px, py))
                            stack.append((px, py))
            if len(comp) <= 2:
                for p in comp:
                    out.putpixel(p, (0, 0, 0, 0))
    return out


def build():
    sheet = Image.open(SRC).convert("RGBA")
    entries = fish()
    out = Image.new("RGBA", (SIZE * COLUMNS, SIZE * len(entries)))
    rows = []
    for r, (name, cfg) in enumerate(entries):
        c = cfg["col"] - 1
        src = sheet.crop((c * 16, 14 * 16, c * 16 + SIZE, 16 * 16))
        frames = [frame(src, f, cfg) for f in range(cfg["frames"])]
        for i, fr in enumerate(frames):
            out.paste(fr, (i * SIZE, r * SIZE))
        rows.append((name, cfg, frames))
    out.save(OUT)
    return rows


def preview(rows, zoom=6):
    bg = (31, 41, 55, 255)
    strip = Image.new("RGBA", (SIZE * zoom * COLUMNS, SIZE * zoom * len(rows)), bg)
    for r, (name, cfg, frames) in enumerate(rows):
        big = []
        for fr in frames:
            b = Image.new("RGBA", fr.size, bg)
            b.alpha_composite(fr)
            big.append(b.resize((SIZE * zoom, SIZE * zoom), Image.NEAREST))
        for i, b in enumerate(big):
            strip.paste(b, (i * SIZE * zoom, r * SIZE * zoom))
        big[0].save(f"{PREVIEW}/{name}.gif", save_all=True, append_images=big[1:], duration=cfg["ms"], loop=0, disposal=2)
    strip.save(f"{PREVIEW}/frames.png")


if __name__ == "__main__":
    rows = build()
    if "--preview" in sys.argv:
        preview(rows)
