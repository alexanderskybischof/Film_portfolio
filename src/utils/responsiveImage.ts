import variants from '../data/imageVariants.json';

/* Resized copies of the site's photos (made by scripts/optimize_images.py) so the browser
   downloads a size that fits the screen instead of the full camera file.

   Spread the result onto an <img>:  <img {...responsiveImage(src, '50vw')} alt="…" />
   `sizes` says how wide the image shows (CSS widths, e.g. '(max-width: 700px) 100vw, 33vw').
   Photos without copies (icons, GIFs) come back unchanged. */

type Variant = { base: string; widths: number[]; ratio: number };

const table = variants as Record<string, Variant>;
const prefix = process.env.PUBLIC_URL || '';

export const responsiveImage = (src: string, sizes: string) => {
  const key = prefix && src.startsWith(prefix) ? src.slice(prefix.length) : src;
  const variant = table[key];
  if (!variant) return { src };

  const url = (width: number) => `${prefix}${variant.base}-${width}.webp`;
  // Fallback for browsers that ignore srcset: the middle size.
  const fallback = variant.widths[Math.min(1, variant.widths.length - 1)];
  return {
    src: url(fallback),
    srcSet: variant.widths.map((width) => `${url(width)} ${width}w`).join(', '),
    sizes,
  };
};

/** A single copy at least `width` px wide (for places that take one URL, like a poster). */
export const imageAtWidth = (src: string, width: number) => {
  const key = prefix && src.startsWith(prefix) ? src.slice(prefix.length) : src;
  const variant = table[key];
  if (!variant) return src;
  const pick = variant.widths.find((w) => w >= width) ?? variant.widths[variant.widths.length - 1];
  return `${prefix}${variant.base}-${pick}.webp`;
};
