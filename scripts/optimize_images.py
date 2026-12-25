"""Make small, fast copies of the site's photos.

The site's photos are full camera files (often 4000+ px wide and several MB each), but they're
shown much smaller. Loading and decoding the full files is what makes pages like Stills lag.
This script finds every photo the site's code references, and for each one writes resized WebP
copies to public/img/ (640, 1280 and 2048 px wide, never larger than the original), plus a
list of them in src/data/imageVariants.json. The site then picks the right size for the screen
(see src/utils/responsiveImage.ts). The originals are left untouched.

Run from the repo root after adding or changing photos (needs Pillow):
    python3 scripts/optimize_images.py
"""

import json
import re
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
SRC = ROOT / "src"
OUT_DIR = PUBLIC / "img"
MANIFEST = SRC / "data" / "imageVariants.json"

WIDTHS = [640, 1280, 2048]
QUALITY = 80
MIN_BYTES = 150_000          # small files (icons, logos) are fine as they are
SKIP = {
    "/noise.png",                       # the film-grain texture tiles across the page: keep it exact
    "/playground/photo-culler.webp",    # animated: a resized copy would lose the motion
}

REF = re.compile(r"(?:\$\{assetPrefix\}|['\"`])(/[^'\"`]+?\.(?:jpe?g|png|webp))", re.IGNORECASE)


def referenced_images():
    found = set()
    for path in SRC.rglob("*.ts*"):
        found.update(REF.findall(path.read_text(encoding="utf-8")))
    return sorted(found)


def slug(src: str) -> str:
    stem = Path(src).stem
    return re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-")


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {}
    before = after = 0

    for src in referenced_images():
        file = PUBLIC / src.lstrip("/")
        if src in SKIP or not file.exists() or file.stat().st_size < MIN_BYTES:
            continue

        im = ImageOps.exif_transpose(Image.open(file))
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        widths = sorted({w for w in WIDTHS if w < im.width} | {min(im.width, WIDTHS[-1])})
        name = slug(src)
        made = []
        for w in widths:
            out = OUT_DIR / f"{name}-{w}.webp"
            if not out.exists() or out.stat().st_mtime < file.stat().st_mtime:
                h = round(im.height * w / im.width)
                im.resize((w, h), Image.LANCZOS).save(out, "WEBP", quality=QUALITY, method=6)
            made.append(w)
            after += out.stat().st_size if w == widths[-1] else 0
        before += file.stat().st_size
        manifest[src] = {"base": f"/img/{name}", "widths": made, "ratio": round(im.width / im.height, 4)}

    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(manifest)} photos: originals {before / 1e6:.1f} MB -> largest copies {after / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
