import { generators, renderers } from '../core/registry';
import { LIGHT_SHADED, lightDirection, renderPayload } from './light-direction';
import { lightElevation } from './light-elevation';
import { lightPickCorrect } from './light-pick-correct';
import { LIGHT_SCENE, multiObjectConsistency, renderScene } from './multi-object-consistency';
import { shadingSpotError } from './shading-spot-error';
import { toneClick } from './tone-click';

/** One registration line per generator. */
generators.register('light-direction', lightDirection);
generators.register('light-elevation', lightElevation);
generators.register('light-pick-correct', lightPickCorrect);
generators.register('shading-spot-error', shadingSpotError);
generators.register('tone-click', toneClick);
generators.register('multi-object-consistency', multiObjectConsistency);

/** Image makers the question UIs reach through `ImageRef`. */
renderers.register(LIGHT_SHADED, renderPayload);
renderers.register(LIGHT_SCENE, renderScene);
