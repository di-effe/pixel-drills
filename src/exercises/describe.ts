import type { Exercise } from '../core/schemas';

const NAMED = (v: unknown): string => String(v).replace(/-/g, ' ');
const base = (p: unknown): string => String(p).split('/').pop()!.replace(/\.yaml$/, '');

/** One plain-language line per auto-check, shown in the exercise checklist before the learner draws anything. */
export function describeCheck(check: Exercise['autoChecks'][number], exercise: Exercise): string {
  const c = check as Record<string, unknown>;
  switch (c.grader) {
    case 'canvas-size': return `The PNG is exactly ${exercise.canvas.w}×${exercise.canvas.h} pixels (export at 1×, no scaling)`;
    case 'palette-subset': return `Only colours from the palette "${base(c.palette ?? exercise.palette)}"`;
    case 'palette-count': return `Uses ${c.min !== undefined ? `at least ${c.min} and ` : ''}${c.max !== undefined ? `at most ${c.max} ` : ''}colours`.replace(/ $/, '');
    case 'orphans': return `At most ${c.max ?? 0} orphan pixel${c.max === 1 ? '' : 's'} (single pixels unlike all their neighbours)`;
    case 'light-direction': return `Each form reads as lit from the ${NAMED(c.expected)} (within ${c.tolerance ?? 45}°)`;
    case 'light-consistency': return `All forms agree on one light direction (within ${c.tolerance ?? 45}°)`;
    case 'pillow': return 'No pillow shading: brightness follows a lamp, not distance from the centre';
    case 'banding': return 'No banding: tones follow the light, not parallel stripes along the outline';
    case 'doubles': return `At most ${c.max ?? 0} double${c.max === 1 ? '' : 's'} (L-corners that thicken a 1-px line)`;
    case 'line-consistency': return `${c.ratio ? `Run ratio ${c.ratio}; ` : ''}clean line, at most ${c.maxJaggies ?? 0} jaggies`;
    case 'curve-monotonic': return 'Smooth curve: run lengths grow or shrink steadily';
    case 'circle-clean': return `${Array.isArray(c.sizes) ? `Circles of ${(c.sizes as number[]).join(', ')} px, left to right; ` : ''}${c.count ? `${c.count} separate circles; e` : 'E'}ach one is a filled circle: symmetric left-right and top-bottom, corners trimmed evenly`;
    case 'outline-clean': return `The outer edge is pixel-perfect: at most ${c.maxDoubles ?? 0} double${c.maxDoubles === 1 ? '' : 's'} (L-corners that thicken the outline)`;
    case 'value-spread': return ['Values (how light each colour looks):', c.neutral ? 'greys only' : '', c.minRange !== undefined ? `darkest to lightest at least ${Math.round(Number(c.minRange) * 100)}% apart` : '', c.minGap !== undefined ? `neighbouring colours at least ${Math.round(Number(c.minGap) * 100)}% apart` : ''].filter(Boolean).join(' ').replace(/ ([a-z])/, ' $1');
    case 'tile-seams': return `Tile repeats without visible seams (at most ${c.maxBreaks ?? 0} breaks)`;
    case 'hue-shift': return `The ramp's hue shifts steadily (at least ${c.minShift ?? 10}°)`;
    default: return `Check: ${NAMED(c.grader)}`;
  }
}
