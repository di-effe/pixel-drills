import { generators } from '../core/registry';
import { lightDirection } from './light-direction';

/** One registration line per generator. */
generators.register('light-direction', lightDirection);
