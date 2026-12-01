import { generators } from '../core/registry';
import { lightDirection } from './light-direction';
import { lightPickCorrect } from './light-pick-correct';
import { shadingSpotError } from './shading-spot-error';

/** One registration line per generator. */
generators.register('light-direction', lightDirection);
generators.register('light-pick-correct', lightPickCorrect);
generators.register('shading-spot-error', shadingSpotError);
