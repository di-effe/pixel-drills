import type { Palette } from './schemas';

/** A GIMP palette (.gpl) file: the plain-text format Aseprite, LibreSprite, GIMP, Krita and Pixelorama all load. */
export function toGpl(p: Pick<Palette, 'name' | 'colours'>): string {
  const rows = p.colours.map((hex, i) => {
    const n = (k: number): string => String(parseInt(hex.slice(1 + 2 * k, 3 + 2 * k), 16)).padStart(3, ' ');
    return `${n(0)} ${n(1)} ${n(2)}\t${hex.toLowerCase()} (${i + 1})`;
  });
  return ['GIMP Palette', `Name: ${p.name}`, 'Columns: 8', '#', ...rows, ''].join('\n');
}

/** File name for a download: `Drills Vivid 16` becomes `drills-vivid-16.gpl`. */
export const gplFileName = (name: string): string => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.gpl`;
