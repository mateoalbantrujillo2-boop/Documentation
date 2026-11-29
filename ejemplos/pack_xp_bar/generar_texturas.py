#!/usr/bin/env python3
"""Genera las texturas de barra de XP (0% a 100%, cada 5%).

Uso:  python3 ejemplos/pack_xp_bar/generar_texturas.py
Requiere Pillow:  pip install pillow
"""
from pathlib import Path

from PIL import Image, ImageDraw

W, H = 512, 32
BORDER = (0, 0, 0, 255)
TRACK = (58, 58, 64, 255)
OUT = Path(__file__).parent / "RP" / "textures" / "ui"


def color_para(pct: int) -> tuple[int, int, int, int]:
    if pct >= 66:
        return (80, 220, 90, 255)     # verde
    if pct >= 33:
        return (240, 200, 60, 255)    # amarillo
    return (225, 70, 70, 255)         # rojo


def make(pct: int, path: Path) -> None:
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W - 1, H - 1], fill=BORDER)
    d.rectangle([2, 2, W - 3, H - 3], fill=TRACK)

    usable = W - 4
    fill_w = int(usable * pct / 100)
    if fill_w > 0:
        c = color_para(pct)
        d.rectangle([2, 2, 2 + fill_w - 1, H - 3], fill=c)
        hi = tuple(min(255, v + 55) if i < 3 else v for i, v in enumerate(c))
        d.rectangle([2, 3, 2 + fill_w - 1, 8], fill=hi)
    img.save(path)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for pct in range(0, 101, 5):
        make(pct, OUT / f"xpbar_{pct}.png")
    print(f"OK: 21 texturas en {OUT}")


if __name__ == "__main__":
    main()
