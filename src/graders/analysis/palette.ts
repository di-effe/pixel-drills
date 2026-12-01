import type { PixelImage } from '../../core/registry';

/** Pixels with alpha below this count as transparent (not part of the palette, not part of any cluster). */
export const ALPHA_CUTOFF = 128;

export const isOpaque = (img: PixelImage, x: number, y: number): boolean => img.data[(y * img.width + x) * 4 + 3]! >= ALPHA_CUTOFF;

/** Colour of an opaque pixel as `#rrggbb`; undefined when transparent or out of bounds. */
export function hexAt(img: PixelImage, x: number, y: number): string | undefined {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height || !isOpaque(img, x, y)) return undefined;
  const i = (y * img.width + x) * 4;
  return '#' + [0, 1, 2].map((k) => img.data[i + k]!.toString(16).padStart(2, '0')).join('');
}

/** Opaque colours with their pixel counts, most used first. Transparency is ignored. */
export function extractPalette(img: PixelImage): { hex: string; count: number }[] {
  const counts = new Map<string, number>();
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const h = hexAt(img, x, y);
    if (h) counts.set(h, (counts.get(h) ?? 0) + 1);
  }
  return [...counts].map(([hex, count]) => ({ hex, count })).sort((a, b) => b.count - a.count || a.hex.localeCompare(b.hex));
}

export const colourCount = (img: PixelImage): number => extractPalette(img).length;
