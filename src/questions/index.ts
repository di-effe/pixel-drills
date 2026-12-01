import { questionTypes } from '../core/registry';
import { clickPixel } from './click-pixel';
import { animScrub } from './anim-scrub';
import { compareAb } from './compare-ab';
import { dirRing } from './dir-ring';
import { drawToSpec } from './draw-to-spec';
import { fixPixels } from './fix-pixels';
import { mcq } from './mcq';
import { order } from './order';
import { pairMatch } from './pair-match';
import { pickCorrect } from './pick-correct';
import { sliderEstimate } from './slider-estimate';
import { spotError } from './spot-error';

/** One registration line per question type. */
questionTypes.register(mcq.id, mcq);
questionTypes.register(clickPixel.id, clickPixel);
questionTypes.register(dirRing.id, dirRing);
questionTypes.register(pickCorrect.id, pickCorrect);
questionTypes.register(spotError.id, spotError);
questionTypes.register(order.id, order);
questionTypes.register(sliderEstimate.id, sliderEstimate);
questionTypes.register(pairMatch.id, pairMatch);
questionTypes.register(fixPixels.id, fixPixels);
questionTypes.register(compareAb.id, compareAb);
questionTypes.register(animScrub.id, animScrub);
questionTypes.register(drawToSpec.id, drawToSpec);
