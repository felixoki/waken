import sys
from PIL import Image, ImageDraw, ImageFont

FONT = "client/public/fonts/PixelifySans.ttf"
SIZE = 2 * 1000 / 91.7
INK = (244, 239, 230, 255)
SHADOW = (20, 16, 24, 200)


def render(text: str, scale: int, out: str) -> None:
    font = ImageFont.truetype(FONT, SIZE)
    left, top, right, bottom = font.getbbox(text)
    w, h = right - left + 4, bottom - top + 4
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    draw.fontmode = "1"
    draw.text((-left, -top), text, font=font, fill=255)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    img.paste(Image.new("RGBA", (w - 2, h - 2), SHADOW), (2, 2), mask.crop((0, 0, w - 2, h - 2)))
    img.paste(Image.new("RGBA", (w, h), INK), (0, 0), mask)
    img.resize((w * scale, h * scale), Image.NEAREST).save(out)


render(sys.argv[1], int(sys.argv[2]), sys.argv[3])
