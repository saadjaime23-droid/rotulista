// An order for a sign, and the way it travels in a link.
import { BENDS, LETTERS, PICTURES, styles } from '../src/index.js';
import { SHAPES } from './text.js';

const KEYS = { name: 'n', top: 't', bottom: 'b', price: 'p', picture: 'd', style: 'c', letters: 'l', bend: 'f', shape: 's', seed: 'o' };
const LONGEST = { name: 60, top: 60, bottom: 90, price: 24 };

/** Fills in what is missing and drops what does not exist. */
export function order(o) {
  const style = Object.hasOwn(styles, o.style ?? '') ? o.style : 'taqueria';
  const text = Object.fromEntries(Object.keys(LONGEST).map((k) => [k, String(o[k] ?? '').slice(0, LONGEST[k])]));
  return {
    ...text,
    picture: PICTURES.includes(o.picture) ? o.picture : '',
    style,
    letters: LETTERS.includes(o.letters) ? o.letters : styles[style].letters,
    bend: BENDS.includes(o.bend) ? o.bend : styles[style].bend,
    shape: Object.hasOwn(SHAPES, o.shape ?? '') ? o.shape : 'wide',
    seed: Math.min(9999, Math.max(1, Math.trunc(Number(o.seed)) || 1)),
  };
}

export const link = (o) => new URLSearchParams(Object.entries(KEYS).filter(([k]) => o[k] !== '').map(([k, short]) => [short, String(o[k])])).toString();

export function read(hash) {
  const query = new URLSearchParams(hash.replace(/^#/, ''));
  return query.has('n') ? order(Object.fromEntries(Object.entries(KEYS).map(([k, short]) => [k, query.get(short) ?? undefined]))) : null;
}

/** What paint() needs to know. */
export function options({ name, shape, ...rest }, more) {
  const [width, height] = SHAPES[shape];
  return [name, { ...rest, width, height, ...more }];
}
