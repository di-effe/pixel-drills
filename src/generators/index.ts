import { generators, renderers } from '../core/registry';
import { curveClickBump, curveMonotonic } from './curve-monotonic';
import { circleClickBump, circlePickBest } from './circles';
import { silhouetteGuess } from './silhouette-guess';
import { OUTLINE_DOUBLES, outlineDoublesClick, outlineStyleIdentify, renderOutlineDoubles, seloutPickCorrect } from './outlines';
import { OUTLINE_STYLED, renderOutlined } from '../render/outlines';
import { doublesClick } from './doubles-click';
import { lineRatioJaggies } from './line-ratio-jaggies';
import { linePickClean } from './line-pick-clean';
import { LINE_PIXELS, renderLinePixels } from '../render/lines';
import { LINES_FIGURE, renderLinesFigure } from '../render/lines-figure';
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
generators.register('line-ratio-jaggies', lineRatioJaggies);
generators.register('line-pick-clean', linePickClean);
generators.register('doubles-click', doublesClick);
generators.register('curve-monotonic', curveMonotonic);
generators.register('curve-click-bump', curveClickBump);
generators.register('circle-pick-best', circlePickBest);
generators.register('circle-click-bump', circleClickBump);
generators.register('silhouette-guess', silhouetteGuess);
generators.register('outline-style-identify', outlineStyleIdentify);
generators.register('selout-pick-correct', seloutPickCorrect);
generators.register('outline-doubles-click', outlineDoublesClick);

/** Image makers the question UIs reach through `ImageRef`. */
renderers.register(LIGHT_SHADED, renderPayload);
renderers.register(LIGHT_SCENE, renderScene);
renderers.register(LINE_PIXELS, renderLinePixels);
renderers.register(LINES_FIGURE, renderLinesFigure);
renderers.register(OUTLINE_STYLED, renderOutlined);
renderers.register(OUTLINE_DOUBLES, renderOutlineDoubles);
