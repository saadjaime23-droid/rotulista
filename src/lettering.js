// Sets a line of text inside a box and bends it, the way a sign painter plans a wall before opening the paint.
import { bend, bounds, parse } from './path.js';
import adornada from './letters/adornada.js';
import cursiva from './letters/cursiva.js';
import gorda from './letters/gorda.js';
import pincel from './letters/pincel.js';
import ranchera from './letters/ranchera.js';
import veloz from './letters/veloz.js';

export const LETTERS = { ranchera, cursiva, gorda, veloz, adornada, pincel };

/** Top and bottom of the line at every point from left (0) to right (1), as parts of its height. */
export const BENDS = {
  straight: () => [0, 1],
  arch: (u) => { const k = (2 * u - 1) ** 2; return [0.3 * k, 0.72 + 0.28 * k]; },
  rise: (u) => [0.3 * (1 - u), 0.74 + 0.26 * (1 - u)],
  bulge: (u) => { const k = (2 * u - 1) ** 2; return [0.2 * k, 1 - 0.2 * k]; },
  crown: (u) => [0.34 * (2 * u - 1) ** 2, 1],
  valley: (u) => [0.32 * (1 - (2 * u - 1) ** 2), 1],
  wave: (u) => { const k = 0.13 * Math.sin(u * Math.PI * 2); return [0.13 - k, 0.87 - k]; },
  grow: (u) => [0.36 * (1 - u), 1],
};

const COUSINS = { ẞ: 'ß', Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', ı: 'i', '\t': ' ' };

/** Letters the typeface has not got are left without their accent, or out. */
function letter(font, char) {
  return font.letters[char] ?? font.letters[COUSINS[char]] ?? font.letters[char.normalize('NFD')[0]] ?? font.letters[char.toUpperCase()];
}

/** The characters of a text that no brush here knows how to paint. */
export const unknown = (text, font = LETTERS.ranchera) => [...new Set(text.normalize('NFC'))].filter((char) => char !== '|' && !/\s/.test(char) && !letter(font, char));

const cache = new WeakMap();
function outline(glyph) {
  if (!cache.has(glyph)) cache.set(glyph, parse(glyph[1]));
  return cache.get(glyph);
}

/** The letters of a line one after another, 1000 units to the em. */
function set(text, font, spacing) {
  const run = [], plain = (char) => char.normalize('NFD')[0];
  let x = 0, before = '';
  for (const char of text.normalize('NFC')) {
    const glyph = letter(font, char);
    if (!glyph) continue;
    x += font.kerning[before + plain(char)] ?? 0;
    run.push({ char, x, glyph });
    x += glyph[0] + spacing;
    before = plain(char);
  }
  const boxes = run.filter((l) => l.glyph[1]).map((l) => { const b = bounds(outline(l.glyph)); return [b[0] + l.x, b[1], b[2] + l.x, b[3]]; });
  const box = boxes.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  return { run, box };
}

/** How big a line can be painted in a space. */
function fit(box, width, height, stretch, tall = stretch) {
  if (!Number.isFinite(box[0])) return { sx: 0, sy: 0, w: 0, h: 0 };
  const w = box[2] - box[0], h = box[3] - box[1];
  let sx = width / w, sy = height / h;
  if (sx > sy * stretch) sx = sy * stretch;
  if (sy > sx * tall) sy = sx * tall;
  return { sx, sy, w: w * sx, h: h * sy };
}

/**
 * One line of letters in a box. Gives the whole outline and every letter on its own, with a function
 * that says where any point of the flat line ends up on the wall.
 */
export function line(text, { font, x, y, width, height, bend: name = 'straight', align = 'center', stretch = 1.25, tall = stretch, spacing = 0, shaky, trim = false }) {
  const { run, box } = set(text, font, spacing);
  if (!run.some((l) => l.glyph[1])) return null;
  // Lines that share a wall look even when they stand on the same height, with or without a g or an accent.
  if (trim) { box[1] = Math.min(box[1], -font.cap); box[3] = Math.max(box[3], 0); }
  const { sx, sy, w, h } = fit(box, width, height, stretch, tall);
  const left = x + (align === 'left' ? 0 : align === 'right' ? width - w : (width - w) / 2);
  const top = y + (height - h) / 2;
  const edge = BENDS[name] ?? BENDS.straight;
  const move = (px, py) => {
    const [a, b] = edge(Math.min(1, Math.max(0, (px - left) / w)));
    return [px, top + h * (a + (b - a) * ((py - top) / h))];
  };
  const letters = [];
  for (const { char, x: at, glyph } of run) {
    if (!glyph[1]) continue;
    // No two letters come out the same: a hair of tilt, size and height in each.
    const tilt = shaky ? shaky.between(-0.011, 0.011) : 0, grow = shaky ? shaky.between(0.985, 1.015) : 1, lift = shaky ? shaky.between(-0.007, 0.007) * h : 0;
    const middle = at + glyph[0] / 2;
    const flat = outline(glyph).map((contour) => contour.map((p) => {
      const q = [];
      for (let i = 0; i < p.length; i += 2) {
        const gx = (p[i] + at - middle) * grow, gy = p[i + 1] * grow;
        q.push(left + (middle + gx - gy * tilt - box[0]) * sx, top + (gy + gx * tilt - box[1]) * sy + lift);
      }
      return q;
    }));
    letters.push({ char, flat: bounds(flat), shape: bend(flat, move, h / 7) });
  }
  return { letters, shape: letters.flatMap((l) => l.shape), move, left, top, width: w, height: h, size: sy * font.cap };
}

/** Breaks a name into as many lines as make it biggest. A | in the text decides instead. */
export function split(text, font, width, height, most = 3) {
  if (text.includes('|')) return text.split('|').map((t) => t.trim()).filter(Boolean);
  const words = text.split(/\s+/).filter(Boolean);
  let best = [words.join(' ')], score = 0;
  const ways = (left, lines) => {
    if (!left.length) {
      const size = Math.min(...lines.map((l) => { const { sx, sy } = fit(set(l, font, 0).box, width, height / lines.length * 0.95, 1.2, 1.4); return Math.min(sx * 1.2, sy); }));
      if (size > score * 1.15) { score = size; best = lines; }
      return;
    }
    if (lines.length === most) return;
    for (let n = left.length; n > 0; n--) ways(left.slice(n), [...lines, left.slice(0, n).join(' ')]);
  };
  if (words.length > 1) ways(words, []);
  return best;
}
