import { generators } from '../core/registry';
import { lightDirection } from './light-direction';
import { lightPickCorrect } from './light-pick-correct';

/** One registration line per generator. */
generators.register('light-direction', lightDirection);
generators.register('light-pick-correct', lightPickCorrect);
