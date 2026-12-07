"""Make the Playground "Photo Culler" GIF: a stack of your photos being sifted through.

Each photo sits on top of the stack, gets a small ✓ (keep) or ✕ (skip) badge, then flicks
off to the right (keep) or left (skip) while the next photo rises to the top. It loops.

Run from the repo root (needs Pillow):
    python3 scripts/make_photo_culler_gif.py
Writes public/playground/photo-culler.gif with a transparent background, so only the photos
show on the page (the site adds the soft shadow with CSS). Edit PHOTOS to use other images.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
OUT = PUBLIC / "playground" / "photo-culler.gif"

# (file in public/, keep?) in the order they're sifted. The last one is the keeper it lands on.
PHOTOS = [
    ("Photo Album 1 - 01.jpg", False),
    ("JSA GM1 - 010.jpg", True),
    ("wbur9.29 - 29.jpg", False),
    ("Kyodai1 - 10.jpg", True),
    ("DSC07900.jpg", False),
    ("DSC07806.jpg", True),
]

CANVAS = (420, 300)          # GIF size (shown at ~300px wide, so this stays sharp on retina)
CARD = (288, 192)            # photo size on the card (3:2)
BORDER = 5                   # white print border
FPS = 14
HOLD = 9                     # frames a photo rests on top (badge fades in during the hold)
FLICK = 9                    # frames for the flick-off / next-card rise
STACK_BEHIND = [(10, -4, 3.5), (-8, 6, -3.0)]  # (dx, dy, degrees) of the cards underneath


def load_card(name: str) -> Image.Image:
    """Photo cropped to 3:2, with a white print border and a soft drop shadow (RGBA)."""
    im = ImageOps.exif_transpose(Image.open(PUBLIC / name)).convert("RGB")
    im = ImageOps.fit(im, CARD, Image.LANCZOS, centering=(0.5, 0.45))
    card = Image.new("RGBA", (CARD[0] + BORDER * 2, CARD[1] + BORDER * 2), (245, 243, 238, 255))
    card.paste(im, (BORDER, BORDER))
    return card


def badge(keep: bool, alpha: float) -> Image.Image:
    """Round ✓ / ✕ badge, drawn at 4x and scaled down for smooth edges."""
    s = 4
    size = 46
    big = Image.new("RGBA", (size * s, size * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    a = int(255 * alpha)
    d.ellipse((2 * s, 2 * s, (size - 2) * s, (size - 2) * s), fill=(12, 12, 12, int(220 * alpha)), outline=(255, 255, 255, a), width=2 * s)
    w = 3 * s
    if keep:
        d.line([(14 * s, 24 * s), (20 * s, 30 * s), (32 * s, 16 * s)], fill=(255, 255, 255, a), width=w, joint="curve")
    else:
        d.line([(16 * s, 16 * s), (30 * s, 30 * s)], fill=(255, 255, 255, a), width=w)
        d.line([(30 * s, 16 * s), (16 * s, 30 * s)], fill=(255, 255, 255, a), width=w)
    return big.resize((size, size), Image.LANCZOS)


def ease(t: float) -> float:
    return t * t * (3 - 2 * t)


def place(canvas: Image.Image, card: Image.Image, cx: float, cy: float, angle: float, scale: float = 1.0, alpha: float = 1.0):
    im = card
    if scale != 1.0:
        im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.LANCZOS)
    im = im.rotate(angle, resample=Image.BICUBIC, expand=True)
    if alpha < 1.0:
        im.putalpha(im.getchannel("A").point(lambda v: int(v * alpha)))
    canvas.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))


def main():
    cards = [load_card(name) for name, _ in PHOTOS]
    cx, cy = CANVAS[0] / 2, CANVAS[1] / 2
    n = len(cards)
    frames = []

    for i in range(n):
        keep = PHOTOS[i][1]
        top, nxt, third = cards[i], cards[(i + 1) % n], cards[(i + 2) % n]

        for f in range(HOLD + FLICK):
            canvas = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
            flick = max(0.0, (f - HOLD) / (FLICK - 1)) if f >= HOLD else 0.0
            t = ease(flick)

            # Cards underneath: the next one rises from the first "behind" slot to the top.
            (dx2, dy2, a2), (dx1, dy1, a1) = STACK_BEHIND[1], STACK_BEHIND[0]
            place(canvas, third, cx + dx2, cy + dy2, a2, 0.96)
            place(canvas, nxt, cx + dx1 * (1 - t), cy + dy1 * (1 - t), a1 * (1 - t), 0.96 + 0.04 * t)

            # Top card: rests, then flicks off right (keep) or left (skip) with a tilt.
            direction = 1 if keep else -1
            x = cx + direction * t * (CANVAS[0] * 0.85)
            y = cy - 18 * t + 30 * t * t
            angle = -direction * 16 * t
            place(canvas, top, x, y, angle)

            # Badge fades in during the hold and leaves with the card.
            if f >= 3:
                b_alpha = min(1.0, (f - 3) / 3) * (1.0 - t)
                if b_alpha > 0.02:
                    b = badge(keep, b_alpha)
                    bx = x + CARD[0] / 2 - 30 + direction * 0
                    by = y - CARD[1] / 2 + 6
                    canvas.alpha_composite(b, (int(bx - b.width / 2), int(by - b.height / 2)))

            frames.append(canvas)

    # One palette (255 colors + 1 transparent) built from every photo's resting frame: colors stay
    # steady from frame to frame, and dithering hides banding in skies and gradients.
    per = HOLD + FLICK
    rest = [frames[i * per + HOLD - 1].convert("RGB") for i in range(n)]
    sample = Image.new("RGB", (CANVAS[0], CANVAS[1] * len(rest)))
    for k, fr in enumerate(rest):
        sample.paste(fr, (0, CANVAS[1] * k))
    palette = sample.quantize(colors=255, method=Image.MEDIANCUT)
    TRANSPARENT = 255
    gif_frames = []
    for fr in frames:
        q = fr.convert("RGB").quantize(palette=palette, dither=Image.FLOYDSTEINBERG)
        clear = fr.getchannel("A").point(lambda v: 255 if v < 128 else 0)
        q.paste(TRANSPARENT, mask=clear)
        q.info["transparency"] = TRANSPARENT
        gif_frames.append(q)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    durations = []
    for i in range(n):
        durations += [int(1000 / FPS)] * (HOLD + FLICK)
    gif_frames[0].save(
        OUT, save_all=True, append_images=gif_frames[1:], duration=durations, loop=0,
        optimize=False, transparency=TRANSPARENT, disposal=2,  # 2 = clear each frame, needed with transparency
    )
    print(f"wrote {OUT.relative_to(ROOT)}: {len(frames)} frames, {OUT.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
