#!/usr/bin/env python3
"""Generate Vela's app icon, adaptive icon, splash tile and favicon.

Pure Pillow, no external assets. Run from the project root:
    python3 scripts/generate-assets.py
"""
from __future__ import annotations

import math
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")

TOP = (43, 179, 255)      # #2BB3FF
MID = (76, 111, 255)      # #4C6FFF
BOTTOM = (155, 92, 255)   # #9B5CFF

# Send-arrow shape, normalised to the icon canvas.
PLANE = [
    (0.285, 0.720),
    (0.775, 0.500),
    (0.285, 0.280),
    (0.285, 0.445),
    (0.585, 0.500),
    (0.285, 0.555),
]


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vertical_gradient(size: int) -> Image.Image:
    img = Image.new("RGB", (size, size))
    draw = ImageDraw.Draw(img)
    for y in range(size):
        t = y / (size - 1)
        if t < 0.5:
            color = lerp(TOP, MID, t / 0.5)
        else:
            color = lerp(MID, BOTTOM, (t - 0.5) / 0.5)
        draw.line([(0, y), (size, y)], fill=color)
    return img


def radial_glow(size: int, cx: float, cy: float, radius: float,
                color: tuple[int, int, int], strength: float) -> Image.Image:
    """Soft radial light as an RGBA layer (drawn small, then upscaled)."""
    small = 256
    layer = Image.new("RGBA", (small, small), (0, 0, 0, 0))
    px = layer.load()
    r2 = (radius * small) ** 2
    for y in range(small):
        for x in range(small):
            dx = x - cx * small
            dy = y - cy * small
            d2 = dx * dx + dy * dy
            if d2 >= r2:
                continue
            falloff = 1 - math.sqrt(d2 / r2)
            alpha = int(max(0, min(1, falloff ** 2)) * 255 * strength)
            if alpha:
                px[x, y] = (*color, alpha)
    return layer.resize((size, size), Image.LANCZOS)


def rounded_mask(size: int, radius_ratio: float = 0.225) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    r = int(size * radius_ratio)
    draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=255)
    return mask


def plane_points(size: int, scale: float = 1.0) -> list[tuple[int, int]]:
    cx, cy = 0.5, 0.5
    return [
        (
            int((cx + (x - 0.5) * scale) * size),
            int((cy + (y - 0.5) * scale) * size),
        )
        for x, y in PLANE
    ]


def draw_plane(layer: Image.Image, size: int, scale: float = 1.0,
               color=(255, 255, 255, 255)) -> None:
    # Soft drop shadow first.
    shadow = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.polygon(plane_points(size, scale), fill=(4, 10, 30, 110))
    shadow = shadow.filter(ImageFilter.GaussianBlur(size * 0.012))
    layer.alpha_composite(shadow, dest=(0, int(size * 0.012)))

    draw = ImageDraw.Draw(layer)
    draw.polygon(plane_points(size, scale), fill=color)


def tile(size: int, with_plane: bool = True, rounded: bool = True) -> Image.Image:
    base = vertical_gradient(size).convert("RGBA")

    # Ambient light from the top-left and a violet lift bottom-right.
    base.alpha_composite(radial_glow(size, 0.18, 0.06, 0.75, (255, 255, 255), 0.30))
    base.alpha_composite(radial_glow(size, 0.88, 0.92, 0.65, (255, 140, 255), 0.22))

    if with_plane:
        draw_plane(base, size)

    if rounded:
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out.paste(base, (0, 0), rounded_mask(size))
        return out
    return base


def main() -> None:
    os.makedirs(ASSETS, exist_ok=True)

    # Full-bleed store icon (no transparency, the OS applies its own mask).
    icon = tile(1024, rounded=False)
    icon.convert("RGB").save(os.path.join(ASSETS, "icon.png"))

    # Adaptive icon: background + foreground are separate layers.
    background = tile(1024, with_plane=False, rounded=False).convert("RGB")
    background.save(os.path.join(ASSETS, "android-icon-background.png"))

    foreground = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    draw_plane(foreground, 1024, scale=0.72)
    foreground.save(os.path.join(ASSETS, "android-icon-foreground.png"))

    mono = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    draw = ImageDraw.Draw(mono)
    draw.polygon(plane_points(1024, 0.72), fill=(255, 255, 255, 255))
    mono.save(os.path.join(ASSETS, "android-icon-monochrome.png"))

    # Rounded splash tile on the dark splash background.
    splash = tile(1024)
    splash.save(os.path.join(ASSETS, "splash-icon.png"))

    # Browser favicon.
    favicon = tile(128)
    favicon.save(os.path.join(ASSETS, "favicon.png"))

    print("Generated icon, adaptive icon, splash and favicon.")


if __name__ == "__main__":
    main()
