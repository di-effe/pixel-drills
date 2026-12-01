import { generators, renderers } from '../core/registry';
import { LIGHT_SHADED, lightDirection, renderPayload } from './light-direction';
import { lightPickCorrect } from './light-pick-correct';
import { shadingSpotError } from './shading-spot-error';

/** One registration line per generator. */
generators.register('light-direction', lightDirection);
generators.register('light-pick-correct', lightPickCorrect);
generators.register('shading-spot-error', shadingSpotError);

/** Image makers the question UIs reach through `ImageRef`. */
renderers.register(LIGHT_SHADED, renderPayload);
