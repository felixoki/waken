import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[4]
SRC = ROOT / "client/public/assets/sprites/animals"
SHEETS = ["idle", "walking", "running"]
FRAME = 32
PAD = 8

NUB_TIP = (37, 28, 28)
CREAM = {(247, 225, 171), (225, 195, 146), (204, 167, 133)}
NUB = {(37, 28, 28), (57, 43, 42)}
OUTLINE = (59, 45, 42)
TONE = {"1": (215, 179, 122), "2": (196, 160, 118), "3": (168, 133, 103)}

FRONT = [
    "1....",
    "2.1..",
    "2.2..",
    "222..",
    "..2..",
    "..22.",
    "...3o",
]
SIDE = [
    "...1.",
    ".1.2.",
    ".2.2.",
    ".222.",
    ".2...",
    "12...",
    ".o...",
]


def stamp(rows, mirror=False):
    oy = next(i for i, r in enumerate(rows) if "o" in r)
    ox = rows[oy].index("o")
    out = {}
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in TONE:
                dx = x - ox
                out[(-dx if mirror else dx, y - oy)] = c
    out[(0, 0)] = "3"
    return out


def draw(px, w, h, ox, oy, shape, tones):
    for (dx, dy) in shape:
        for nx, ny in ((dx + 1, dy), (dx - 1, dy), (dx, dy + 1), (dx, dy - 1)):
            if (nx, ny) in shape:
                continue
            x, y = ox + nx, oy + ny
            if 0 <= x < w and 0 <= y < h and (px[x, y][3] == 0 or px[x, y][:3] in NUB):
                px[x, y] = OUTLINE + (255,)
    for (dx, dy), c in shape.items():
        x, y = ox + dx, oy + dy
        if 0 <= x < w and 0 <= y < h:
            px[x, y] = tones[c] + (255,)


def tips(fr):
    px = fr.load()
    w, h = fr.size
    found = []
    for y in range(PAD, PAD + 12):
        for x in range(w):
            if px[x, y][:3] == NUB_TIP and px[x, y][3] == 255 and px[x, y - 1][3] == 0:
                found.append((x, y))
    top = min((y for _, y in found), default=None)
    return [p for p in found if p[1] == top]


def lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def unspot(fr):
    px = fr.load()
    w, h = fr.size
    fixes = {}
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if px[x, y][3] != 255 or px[x, y][:3] not in CREAM:
                continue
            n = [px[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if any(c[3] != 255 or c[2] > c[0] for c in n):
                continue
            fur = [c for c in n if c[:3] not in CREAM and lum(c) >= 55]
            light = [c for c in n if c[:3] in CREAM]
            if len(light) <= 1 and len(fur) >= 2:
                fixes[(x, y)] = max(set(fur), key=fur.count)
    for p, c in fixes.items():
        px[p] = c


def dress(fr, row):
    unspot(fr)
    px = fr.load()
    w, h = fr.size
    t = tips(fr)
    if not t:
        return
    if row in (0, 1):
        for x, y in sorted(t):
            left = x < w // 2
            draw(px, w, h, x, y, stamp(FRONT, mirror=not left), TONE)
    else:
        x, y = t[0]
        draw(px, w, h, x, y, stamp(SIDE, row == 3), TONE)


def process(src):
    cols, rows = src.width // FRAME, src.height // FRAME
    out = Image.new("RGBA", (src.width, rows * (FRAME + 2 * PAD)), (0, 0, 0, 0))
    for r in range(rows):
        for c in range(cols):
            fr = Image.new("RGBA", (FRAME, FRAME + 2 * PAD), (0, 0, 0, 0))
            fr.paste(src.crop((c * FRAME, r * FRAME, (c + 1) * FRAME, (r + 1) * FRAME)), (0, PAD))
            dress(fr, r)
            out.paste(fr, (c * FRAME, r * (FRAME + 2 * PAD)))
    return out


def preview(dest):
    tiles = []
    for s in SHEETS:
        im = Image.open(SRC / f"stag_{s}.png").convert("RGBA")
        if im.height != 4 * FRAME:
            sys.exit("run variant.py build stag before previewing")
        tiles.append(process(im))
    w = max(t.width for t in tiles)
    h = sum(t.height for t in tiles) + 4 * len(tiles)
    bg = Image.new("RGBA", (w, h), (110, 150, 80, 255))
    y = 0
    for t in tiles:
        bg.alpha_composite(t, (0, y))
        y += t.height + 4
    bg.resize((w * 5, h * 5), Image.NEAREST).save(dest)


def build():
    for s in SHEETS:
        p = SRC / f"stag_{s}.png"
        im = Image.open(p).convert("RGBA")
        if im.height != 4 * FRAME:
            sys.exit(f"{p.name} is already dressed; run variant.py build stag first")
        process(im).save(p)
        print("wrote", p.relative_to(ROOT))


if __name__ == "__main__":
    if sys.argv[1] == "build":
        build()
    else:
        preview(sys.argv[1])
