import { graders } from '../core/registry';
import { canvasSize } from './canvas-size';
import { lightDirection } from './light-direction';
import { orphans } from './orphans';
import { paletteCount } from './palette-count';
import { paletteSubset } from './palette-subset';
import { pillow } from './pillow';

/** One registration line per grader. */
graders.register('canvas-size', canvasSize);
graders.register('palette-subset', paletteSubset);
graders.register('palette-count', paletteCount);
graders.register('orphans', orphans);
graders.register('light-direction', lightDirection);
graders.register('pillow', pillow);
