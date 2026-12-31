import { Board } from './board.js';
import { BENDS, LETTERS, line, split } from './lettering.js';
import { bounds, smooth, sweep, turn, walk, write } from './path.js';
import { PICTURES } from './pictures.js';
import { dice, hash } from './random.js';
import { STYLES } from './styles.js';

const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const escape = (v) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pick = (list, key) => (typeof key === 'string' && Object.hasOwn(list, key) ? list[key] : undefined);
const number = (v, otherwise) => (Number.isFinite(Number(v ?? NaN)) ? Number(v) : otherwise);

/** Without a wall behind it nobody knows what color the page is, so small letters get an edge that stands out from them. */
const edge = (color) => {
  const [r, g, b] = (color.match(/^#(..)(..)(..)$/)?.slice(1) ?? ['0', '0', '0']).map((v) => parseInt(v, 16));
  return 0.3 * r + 0.59 * g + 0.11 * b > 140 ? '#17120f' : '#fffdf6';
};

/** Wide pulls up and down that cover a letter from left to right. */
function cover([x0, y0, x1, y1], width, slant = 0) {
  const inside = Math.max(0, x1 - x0 - width * 0.7), legs = Math.max(1, Math.ceil(inside / (width * 0.42)));
  const points = [];
  for (let i = 0; i <= legs; i++) {
    const x = legs === 1 && inside < 1 ? (x0 + x1) / 2 : x0 + width * 0.35 + inside * i / legs;
    const down = [x - slant, y1 - width * 0.2], up = [x + slant, y0 + width * 0.2];
    points.push(...(i % 2 ? [down, up] : [up, down]));
  }
  return points;
}

/** Wide pulls from side to side. */
function across([x0, y0, x1, y1], width) {
  return cover([y0, x0, y1, x1], width).map(([a, b]) => [b, a]);
}

/** The points of every contour one after another, for a brush that goes around a shape. */
const along = (shape, gap = 9) => shape.flatMap((c) => walk(c, gap));

/** Thin white lines a little inside of the edges that look at the sun. */
function shines(shape, dx, dy, size) {
  const side = turn(shape), sun = Math.hypot(dx, dy), inset = size * 0.075;
  const lines = [];
  for (const contour of shape) {
    const points = walk(contour, size * 0.03);
    let run = [];
    const end = () => {
      const cut = Math.floor(run.length * 0.16) + 1, keep = run.slice(cut, -cut);
      let length = 0;
      for (let i = 1; i < keep.length; i++) length += Math.hypot(keep[i][0] - keep[i - 1][0], keep[i][1] - keep[i - 1][1]);
      if (length > size * 0.16) lines.push({ points: keep, length });
      run = [];
    };
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, ay] = points[i], [bx, by] = points[i + 1];
      const l = Math.hypot(bx - ax, by - ay);
      if (l < 1e-6) continue;
      const nx = side * (by - ay) / l, ny = -side * (bx - ax) / l;
      const lit = -(nx * dx + ny * dy) / sun;
      const p = [(ax + bx) / 2 - nx * inset, (ay + by) / 2 - ny * inset], q = run.at(-1);
      // In a tight inner corner the line would turn back on itself: it ends there.
      const back = q && (p[0] - q[0]) * (bx - ax) + (p[1] - q[1]) * (by - ay) <= 0;
      if (lit <= 0.5 || back) end();
      if (lit > 0.5 && !back) run.push(p);
    }
    end();
  }
  return lines.sort((a, b) => b.length - a.length);
}

function wall(board, { width: W, height: H, style, luck, band }) {
  board.raw(0, `<path d="M0 0H${W}V${H}H0z" fill="${style.wall}"/>`);
  // Old coats of paint, a trowel that went by, and small holes.
  const patches = [], marks = [];
  for (let i = 0; i < 4 + W * H / 90000; i++) {
    // A patch with a wandering edge, wider than tall.
    const x = luck.between(0, W), y = luck.between(0, H), rx = luck.between(70, 240), ry = luck.between(26, 80);
    const ring = Array.from({ length: 11 }, (_, k) => { const a = k / 11 * Math.PI * 2, l = luck.between(0.62, 1.15); return [x + Math.cos(a) * rx * l, y + Math.sin(a) * ry * l]; });
    const mid = (k) => { const a = ring[k % 11], b = ring[(k + 1) % 11]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    patches.push(ring.map((_, k) => [...mid(k), ...ring[(k + 1) % 11], ...mid(k + 1)]));
  }
  for (let i = 0; i < W * H / 9000; i++) {
    const x = luck.between(0, W), y = luck.between(0, H), r = luck.between(0.8, 2.6);
    marks.push(`M${x.toFixed(0)} ${y.toFixed(0)}h${r.toFixed(1)}`);
  }
  const half = patches.length >> 1;
  board.raw(0.1, `<path d="${write(patches.slice(0, half))}" fill="#fff" fill-opacity=".09"/><path d="${write(patches.slice(half))}" fill-opacity=".03"/><path d="${marks.join('')}" stroke="#000" stroke-opacity=".16" stroke-width="2" stroke-linecap="round"/>`);
  if (!band) return;
  const y = H - band;
  const rim = []; for (let i = 0; i <= 8; i++) rim.push([W * i / 8, y + luck.between(-1.5, 1.5)]);
  const strip = [[...smooth(rim)[0], [W, rim[8][1], W, H], [W, H, 0, H], [0, H, 0, rim[0][1]]]];
  board.fill(1, strip, style.band, [across([-20, y, W + 20, H], band * 0.6)], { width: band * 0.62, pace: 2.4 });
  board.stroke(1.1, rim.map(([x, v]) => [x, v - band * 0.13]), style.line, band * 0.055, { pace: 2 });
}

/** The name: big letters with everything a sign painter charges for. */
function big(board, set, { style, luck, extras }) {
  const { letters, shape, size } = set;
  const dx = size * 0.105, dy = size * 0.105;
  const shade = extras.shade ? letters.flatMap((l) => sweep(l.shape, dx, dy)) : [];
  const rim = size * 0.052, legs = size * 0.3;
  const boxes = letters.map((l) => bounds(l.shape));
  // First the color of each letter, then what goes behind it, then its edge: in that order the edge comes out clean.
  board.fill(6, shape, style.name[0], boxes.map((b) => cover(b, legs, size * 0.03)), { width: legs * 1.12, pace: 1.7, then: grain(set, luck) });
  if (extras.blend) blend(board, set, style.name[1], luck);
  if (extras.shade) board.fill(4, shade, style.shade, boxes.map((b) => cover([b[0], b[1], b[2] + dx, b[3] + dy], legs * 1.2)), { width: legs * 1.4, pace: 2.6 });
  if (extras.edge) for (const l of letters) board.outline(5, l.shape, style.edge, rim * 2, { points: along(l.shape), pace: 2.4 });
  if (extras.shine) {
    for (const l of letters) {
      for (const { points } of shines(l.shape, dx, dy, size).slice(0, 2)) board.stroke(8, points, '#fffdf6', size * 0.032, { pace: 1.6 });
    }
  }
}

/** Bristles leave thin streaks in the enamel. */
function grain({ left, top, width, height, move, size }, luck) {
  const dark = [], light = [];
  for (let x = left; x < left + width; x += size * 0.075) {
    const from = luck.between(-0.05, 0.4), to = from + luck.between(0.3, 0.7);
    const at = (v) => { const u = x + (0.5 - v) * size * 0.1; return move(u, top + height * v); };
    (luck.chance(0.5) ? dark : light).push([at(from), at((from + to) / 2), at(to)]);
  }
  const path = (list, color, o) => `<path d="${list.map((p) => write(smooth(p), false)).join('')}" fill="none" stroke="${color}" stroke-opacity="${o}" stroke-width="${(size * 0.028).toFixed(1)}" stroke-linecap="round"/>`;
  return path(dark, '#000', 0.09) + path(light, '#fff', 0.13);
}

/** The lower half in a second color, with the thin lines that make it look as if one melted into the other. */
function blend(board, set, color, luck) {
  const { shape, left, top, width, height, move } = set;
  const row = (v) => Array.from({ length: 15 }, (_, i) => { const x = left - 8 + (width + 16) * i / 14; return move(x, top + height * (v + luck.between(-0.004, 0.004))); });
  board.within(7, shape, () => {
    for (const [v, w] of [[0.93, 0.19], [0.79, 0.17], [0.665, 0.12], [0.575, 0.034], [0.525, 0.021], [0.483, 0.012]]) board.stroke(7, row(v), color, height * w, { cap: 'butt', pace: 3 });
  });
}

/** Small lines are written with one pull. */
function small(board, text, box, { color, font, luck, z = 6, edge }) {
  const set = line(text, { stretch: 1.15, trim: true, ...box, font, shaky: luck });
  if (!set) return;
  const y = (v) => set.top + set.height * v;
  const [a, , b] = bounds(set.shape);
  board.fill(z, set.shape, color, [[[a - 4, y(0.5)], [b + 4, y(0.5)]]], { width: set.height * 1.5, pace: Math.max(0.35, 5 / (text.length + 3)), cap: 'butt' });
  if (edge) board.raw(z - 0.1, board.dry(`<path d="${write(set.shape)}" fill="none" stroke="${edge}" stroke-width="${(set.size * 0.2).toFixed(1)}" stroke-linejoin="round"/>`));
  return set;
}

/** The star with the price. */
function burst(board, text, x, y, r, { style, font, luck }) {
  const points = 13, star = [];
  const turned = luck.between(0, 1);
  for (let i = 0; i < points * 2; i++) {
    const a = (i + turned) / points * Math.PI, l = r * (i % 2 ? luck.between(0.74, 0.79) : luck.between(0.98, 1.1));
    star.push([x + Math.cos(a) * l * 1.08, y + Math.sin(a) * l]);
  }
  const shape = [star.map((p, i) => [...p, ...star[(i + 1) % star.length]])];
  const dx = r * 0.09;
  board.fill(9, sweep(shape, dx, dx), style.shade, [cover([x - r * 1.2, y - r * 1.1, x + r * 1.3, y + r * 1.2], r * 0.7)], { width: r * 0.8, pace: 3 });
  board.outline(9.1, shape, '#17120f', r * 0.075, { points: along(shape), pace: 3 });
  board.fill(9.2, shape, style.burst[0], [cover([x - r * 1.2, y - r * 1.1, x + r * 1.2, y + r * 1.1], r * 0.6)], { width: r * 0.7, pace: 2.4 });
  const lines = split(text, font, r * 1.36, r * 1.0);
  lines.forEach((t, i) => {
    const h = r * 1.02 / lines.length;
    small(board, t, { x: x - r * 0.68, y: y - r * 0.51 + h * i + h * 0.05, width: r * 1.36, height: h * 0.9, stretch: 1.4 }, { color: style.burst[1], font, luck, z: 9.3 });
  });
}

/** The corner where the star covers the least of what is already there. A letter costs more than a bit of the drawing. */
function free(taken, { x0, y0, x1, y1, most, least }) {
  let best = { cost: Infinity };
  for (let r = most; r >= least - 0.01; r -= (most - least) / 4) {
    const w = r * 1.16, h = r * 1.08;
    for (let i = 0; i <= 16; i++) for (let j = 0; j <= 8; j++) {
      const x = x0 + w + (x1 - x0 - 2 * w) * i / 16, y = y0 + h + (y1 - y0 - 2 * h) * j / 8;
      const covered = taken.reduce((sum, [b, dear]) => sum + dear * Math.max(0, Math.min(b[2], x + w) - Math.max(b[0], x - w)) * Math.max(0, Math.min(b[3], y + h) - Math.max(b[1], y - h)), 0);
      // Near a corner, the right one if there is a choice, and as big as it can be.
      const cost = covered / (r * r) + 0.25 * (most - r) / (most - least) + 0.12 * (1 - Math.abs(i / 8 - 1)) + 0.05 * (1 - Math.abs(j / 4 - 1)) + (i < 8 ? 0.02 : 0);
      if (cost < best.cost) best = { x, y, r, cost };
    }
  }
  return best;
}

/** A brush tail under the name. */
function tail(board, set, { style, luck }) {
  const { left, top, width, height } = set;
  const x1 = left + width * 0.97, y1 = top + height * 0.86, x0 = left + width * luck.between(0.16, 0.24), y0 = top + height * 1.17, t = height * 0.055;
  const shape = [[
    [x1, y1, x1 - width * 0.2, y1 + t * 1.2, x0 + width * 0.3, y0 - t * 1.6, x0, y0],
    [x0, y0, x0 + width * 0.3, y0 + t * 0.6, x1 - width * 0.16, y1 + t * 3.6, x1, y1],
  ]];
  const box = bounds(shape), d = set.size * 0.05;
  board.fill(4.1, sweep(shape, d, d), style.shade, [across(box, height * 0.2)], { width: height * 0.24, pace: 3 });
  board.outline(5.1, shape, style.edge, set.size * 0.05, { points: along(shape), pace: 3 });
  board.fill(6.1, shape, style.name[0], [across(box, height * 0.2)], { width: height * 0.24, pace: 2 });
}

/**
 * Paints a sign and gives it back as an SVG file in a string: no typefaces, no scripts, nothing to load.
 */
export function paint(name, options = {}) {
  const text = clean(name).slice(0, 60) || 'Rótulos';
  const named = typeof options.style === 'string' ? options.style : null;
  const own = Object.fromEntries(Object.entries(typeof options.style === 'object' && options.style ? options.style : {}).filter(([, v]) => [v].flat().every((c) => /^[#\w(),.%\s/-]+$/.test(c))));
  const style = { ...(Object.hasOwn(STYLES, named ?? '') ? STYLES[named] : STYLES.taqueria), ...own };
  const top = clean(options.top).slice(0, 60), bottom = clean(options.bottom).slice(0, 90), price = clean(options.price).slice(0, 24);
  const font = pick(LETTERS, options.letters) ?? pick(LETTERS, style.letters) ?? LETTERS.ranchera, bend = pick(BENDS, options.bend) ? options.bend : style.bend;
  const W = Math.round(Math.min(2400, Math.max(300, number(options.width, 1200)))), H = Math.round(Math.min(2400, Math.max(120, number(options.height, 600))));
  const animate = options.animate !== false, seconds = Math.min(60, Math.max(1, number(options.seconds, 9)));
  const picture = pick(PICTURES, options.picture);
  const extras = Object.fromEntries(['blend', 'shade', 'edge', 'shine'].map((k) => [k, options[k] !== false]));
  const seed = number(options.seed, 0), walled = options.wall !== false, brush = options.brush !== false;
  const key = JSON.stringify([text, top, bottom, price, options.picture ?? '', style, options.letters ?? '', bend, W, H, animate, seconds, seed, walled, brush, extras, ...((options.tail ?? true) ? [] : ['no tail'])]);
  const luck = dice(`${text}/${seed}`);
  const board = new Board(`r${hash(key)[0].toString(36)}`, animate);

  const S = Math.min(H, W * 0.62), pad = S * 0.07;
  const band = bottom ? S * 0.19 : 0;
    if (walled) wall(board, { width: W, height: H, style, luck, band });

  let x0 = pad, x1 = W - pad, y0 = pad * 0.9, y1 = H - band - pad * (band ? 1.1 : 0.9);
  const writing = pick(LETTERS, style.writing) ?? LETTERS.ranchera;
  const taken = [];
  // First the plan, with chalk: how much room everything gets. Then the paint.
  const upright = H > W * 0.85;
  let side = 0;
  if (picture && !upright) {
    side = Math.min((y1 - y0) * 0.9, W * 0.3);
    const right = luck.chance(0.5), y = (y0 + y1) / 2 - side / 2;
    taken.push([[right ? x1 - side : x0, y, right ? x1 : x0 + side, y + side], 1]);
    if (right) x1 -= side + pad * 0.7; else x0 += side + pad * 0.7;
  }
  const high = top ? Math.min(S * 0.16, (y1 - y0) * 0.25) : 0, under = top ? pad * 0.6 : 0;
  const tailed = bend === 'rise' && (options.tail ?? true), room = (y1 - y0) * (picture && upright ? 0.62 : 1);
  let space = room - high - under - (tailed ? room * 0.13 : 0);
  const lines = split(text, font, x1 - x0, space).filter((t) => line(t, { font, x: 0, y: 0, width: 9, height: 9 }));
  if (picture && upright) {
    // A tall sign: the picture gets everything the name leaves free.
    const used = lines.reduce((sum, t) => sum + (line(t, { x: 0, y: 0, width: x1 - x0 - S * 0.03, height: space / lines.length * 0.95, font, stretch: 1.22, tall: 1.45 })?.height ?? 0), 0) * 1.05;
    y1 = y0 + high + under + used * (tailed ? 1.2 : 1) + pad * 0.4;
    space = used;
    const left = H - band - pad - y1;
    side = Math.min(W * (price ? 0.72 : 0.86), left);
    taken.push([[W / 2 - side / 2, y1 + (left - side) / 2, W / 2 + side / 2, y1 + (left + side) / 2], 1]);
  }
  const gap = lines.length > 1 ? space * (bend === 'rise' ? -0.05 : 0.05) : 0, each = (space - gap * (lines.length - 1)) / (lines.length || 1);
  const flat = lines.length > 1 && !['rise', 'straight'].includes(bend) ? 'straight' : bend;
  const names = lines.map((t, i) => line(t, { x: x0, y: y0 + high + under + i * (each + gap), width: x1 - x0 - S * 0.03, height: each, font, bend: flat, shaky: luck, stretch: 1.34, tall: 1.45 })).filter(Boolean);
  const spare = names.length === 1 ? (space - names[0].height) / 2 : 0;
  if (top) {
    const set = small(board, top, { x: x0, y: y0 + spare * 0.55, width: x1 - x0 - (price ? S * 0.41 : 0), height: high + spare * 0.35 }, { color: style.top, font: writing, luck, edge: walled ? null : edge(style.top) });
    if (set) taken.push([bounds(set.shape), 4]);
  }
  for (const set of names) {
    big(board, set, { style, luck, extras });
    taken.push(...set.letters.map((l) => [bounds(l.shape), 4]));
  }
  if (side) draw(board, picture, taken[0][0][0], taken[0][0][1], side);
  if (tailed && names.length) tail(board, names.at(-1), { style, luck });
  if (price) {
    const spot = free(taken, { x0: pad * 0.7, y0: pad * 0.7, x1: W - pad * 0.7, y1: H - band - pad * 0.4, most: S * 0.17, least: S * 0.11 });
    burst(board, price, spot.x, spot.y, spot.r, { style, font: LETTERS.ranchera, luck });
  }
  if (bottom) small(board, bottom, { x: pad * 1.4, y: H - band * 0.83, width: W - pad * 2.8, height: band * 0.64 }, { color: walled ? style.bottom : style.top, font: writing, luck, edge: walled ? null : edge(style.top) });

  const label = [top, text, price, bottom].filter(Boolean).join('. ').replaceAll('|', ' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escape(label)}"><title>${escape(label)}</title><!-- Painted with https://github.com/saadjaime23-droid/rotulista -->${board.finish(seconds, brush ? S / 560 : 0)}</svg>`;
}

function draw(board, picture, x, y, side) {
  const scale = side / 200;
  const place = (shape) => shape.map((c) => c.map((p) => p.map((v, i) => (i % 2 ? y : x) + v * scale)));
  for (const item of picture()) {
    const shape = place(item.shape), box = bounds(shape);
    if (item.line) { board.stroke(6, along(shape), item.line, item.width * scale, { d: write(shape, false), pace: 2, cap: 'round' }); continue; }
    const w = Math.min(box[2] - box[0], box[3] - box[1]) * 0.5 + 6 * scale;
    board.fill(6, shape, item.fill, [cover(box, w)], { width: w * 1.15, pace: 2.4 });
    if (item.edge !== 0) board.outline(6, shape, '#17120f', (item.edge ?? 5) * scale, { points: along(shape), pace: 3 });
  }
}

/** One of the drawings by itself. */
export function drawing(name, size = 200) {
  if (!pick(PICTURES, name)) throw new Error(`There is no drawing called ${name}. There are ${Object.keys(PICTURES).join(', ')}.`);
  const board = new Board(`d${hash(name)[0].toString(36)}`, false);
  draw(board, PICTURES[name], 0, 0, 200);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -10 216 216" width="${size}" height="${size}" role="img" aria-label="${name}">${board.finish(1, 0)}</svg>`;
}
