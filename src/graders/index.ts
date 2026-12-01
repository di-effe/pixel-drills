import { graders } from '../core/registry';
import { banding } from './banding';
import { canvasSize } from './canvas-size';
import { curveMonotonic } from './curve-monotonic';
import { doubles } from './doubles';
import { hueShiftGrader } from './hue-shift';
import { lightConsistency } from './light-consistency';
import { lightDirection } from './light-direction';
import { lineConsistency } from './line-consistency';
import { orphans } from './orphans';
import { paletteCount } from './palette-count';
import { paletteSubset } from './palette-subset';
import { pillow } from './pillow';
import { tileSeamsGrader } from './tile-seams';

/** One registration line per grader. */
graders.register('canvas-size', canvasSize);
graders.register('palette-subset', paletteSubset);
graders.register('palette-count', paletteCount);
graders.register('orphans', orphans);
graders.register('light-direction', lightDirection);
graders.register('pillow', pillow);
graders.register('doubles', doubles);
graders.register('line-consistency', lineConsistency);
graders.register('tile-seams', tileSeamsGrader);
graders.register('hue-shift', hueShiftGrader);
graders.register('curve-monotonic', curveMonotonic);
graders.register('light-consistency', lightConsistency);
graders.register('banding', banding);
