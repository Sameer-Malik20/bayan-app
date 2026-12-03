# -*- coding: utf-8 -*-
"""
Generate responsive, clean Bayan App icons (removing black squircle corners)
for Expo assets/ and Android android/app/src/main/res/mipmap-* + splashscreen_logo.png.
"""
import os
from PIL import Image, ImageDraw

APP_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC_ICON = os.path.join(APP_DIR, "file_00000000d38082119bac048be6da1cca.png")
ASSETS_DIR = os.path.join(APP_DIR, "assets")
RES_DIR = os.path.join(APP_DIR, "android", "app", "src", "main", "res")

EMERALD_BG = (3, 38, 20, 255)  # #032614 matching the deep emerald outer edge


def strip_black_corners(im: Image.Image) -> Image.Image:
    """Flood-fill/replace dark near-black outer corners outside the squircle with emerald or transparent."""
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    # BFS flood fill starting from the 4 corners where RGB are near black (< 24)
    visited = set()
    queue = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    for x, y in queue:
        visited.add((x, y))

    corner_pixels = set()
    idx = 0
    while idx < len(queue):
        x, y = queue[idx]
        idx += 1
        r, g, b, _ = px[x, y]
        if r < 24 and g < 28 and b < 24:
            corner_pixels.add((x, y))
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in visited:
                    visited.add((nx, ny))
                    queue.append((nx, ny))

    for x, y in corner_pixels:
        px[x, y] = (0, 0, 0, 0)
    return rgba


def make_full_bleed_square(clean_rgba: Image.Image, size: int = 1024) -> Image.Image:
    base = Image.new("RGBA", (size, size), EMERALD_BG)
    resized = clean_rgba.resize((size, size), Image.Resampling.LANCZOS)
    base.alpha_composite(resized)
    return base


def make_adaptive_foreground(clean_rgba: Image.Image, size: int = 1024) -> Image.Image:
    """Android adaptive icon foreground has safe zone ~66%; scale artwork to ~78% centered on transparent."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    inner = int(size * 0.78)
    resized = clean_rgba.resize((inner, inner), Image.Resampling.LANCZOS)
    offset = (size - inner) // 2
    canvas.alpha_composite(resized, (offset, offset))
    return canvas


def make_round_icon(full_sq: Image.Image, size: int) -> Image.Image:
    im = full_sq.resize((size, size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def main():
    if not os.path.exists(SRC_ICON):
        raise FileNotFoundError(f"Source icon not found: {SRC_ICON}")

    raw = Image.open(SRC_ICON)
    clean_rgba = strip_black_corners(raw)

    # 1. Expo assets
    full_1024 = make_full_bleed_square(clean_rgba, 1024)
    full_1024.save(os.path.join(ASSETS_DIR, "icon.png"), "PNG")

    fg_1024 = make_adaptive_foreground(clean_rgba, 1024)
    fg_1024.save(os.path.join(ASSETS_DIR, "adaptive-icon.png"), "PNG")

    splash_512 = clean_rgba.resize((512, 512), Image.Resampling.LANCZOS)
    splash_512.save(os.path.join(ASSETS_DIR, "splash-icon.png"), "PNG")

    fav_64 = full_1024.resize((64, 64), Image.Resampling.LANCZOS)
    fav_64.save(os.path.join(ASSETS_DIR, "favicon.png"), "PNG")

    # 2. Android mipmaps (webp)
    densities = {
        "mdpi": (48, 108),
        "hdpi": (72, 162),
        "xhdpi": (96, 216),
        "xxhdpi": (144, 324),
        "xxxhdpi": (192, 432),
    }
    for d, (legacy_px, adaptive_px) in densities.items():
        mdir = os.path.join(RES_DIR, f"mipmap-{d}")
        if os.path.isdir(mdir):
            full_1024.resize((legacy_px, legacy_px), Image.Resampling.LANCZOS).save(
                os.path.join(mdir, "ic_launcher.webp"), "WEBP", quality=92
            )
            make_round_icon(full_1024, legacy_px).save(
                os.path.join(mdir, "ic_launcher_round.webp"), "WEBP", quality=92
            )
            fg_1024.resize((adaptive_px, adaptive_px), Image.Resampling.LANCZOS).save(
                os.path.join(mdir, "ic_launcher_foreground.webp"), "WEBP", quality=92
            )

    # 3. Android splashscreen_logo.png
    splash_densities = {
        "mdpi": 288,
        "hdpi": 432,
        "xhdpi": 576,
        "xxhdpi": 864,
        "xxxhdpi": 1152,
    }
    for d, px_sz in splash_densities.items():
        ddir = os.path.join(RES_DIR, f"drawable-{d}")
        p = os.path.join(ddir, "splashscreen_logo.png")
        if os.path.exists(p):
            clean_rgba.resize((px_sz, px_sz), Image.Resampling.LANCZOS).save(p, "PNG")

    print("SUCCESS: Updated Expo assets and all Android mipmap/splash icons.")


if __name__ == "__main__":
    main()
