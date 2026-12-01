import { questionTypes } from '../core/registry';
import { dirRing } from './dir-ring';
import { pickCorrect } from './pick-correct';
import { spotError } from './spot-error';

/** One registration line per question type. */
questionTypes.register(dirRing.id, dirRing);
questionTypes.register(pickCorrect.id, pickCorrect);
questionTypes.register(spotError.id, spotError);
