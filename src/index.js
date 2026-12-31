export { drawing, paint } from './paint.js';
export { unknown } from './lettering.js';
import { BENDS as bends, LETTERS as letters } from './lettering.js';
import { PICTURES as pictures } from './pictures.js';
import { STYLES } from './styles.js';

/** What there is to choose from. */
export const styles = STYLES;
export const LETTERS = Object.keys(letters);
export const BENDS = Object.keys(bends);
export const PICTURES = Object.keys(pictures);
