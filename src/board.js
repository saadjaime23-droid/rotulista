// The wall and the clock. Everything painted on it knows how it looks when it is done and how the brush got there.
import { measure, smooth, write } from './path.js';

const n = (v, places = 2) => String(Number(v.toFixed(places)));

export class Board {
  constructor(id, animate) {
    this.id = id;
    this.animate = animate;
    this.layers = [];
    this.clips = [];
    this.moves = [];
    this.clock = 0;
  }

  /** Counts time for one pull of the brush: long ones are faster than short ones. */
  #pull(points, color, pace = 1) {
    const length = measure(points);
    const start = this.clock + (this.moves.length ? 0.05 : 0);
    const time = (0.05 + 0.021 * Math.sqrt(length)) / pace;
    this.clock = start + time;
    this.moves.push({ start, time, points, color });
    return { start, time };
  }

  #add(z, markup) {
    this.layers.push({ z, markup });
  }

  /** A line of paint. */
  stroke(z, points, color, width, { cap = 'round', d, pace, extra = '' } = {}) {
    const path = d ?? write(smooth(points), false);
    const look = `fill="none" stroke="${color}" stroke-width="${n(width, 1)}" stroke-linecap="${cap}" stroke-linejoin="round"${extra}`;
    if (!this.animate) return this.#add(z, `<path d="${path}" ${look}/>`);
    const { start, time } = this.#pull(points, color, pace);
    this.#add(z, `<path d="${path}" ${look} ${this.when(start, time)}/>`);
  }

  /** The outline of a shape, one contour after another. */
  outline(z, shape, color, width, { pace, points, extra = '' } = {}) {
    this.stroke(z, points, color, width, { d: write(shape), pace, extra });
  }

  /** A shape filled with paint. The brush covers it with wide pulls and never leaves its edge. */
  fill(z, shape, color, pulls, { width, pace, then = '', cap = 'round' } = {}) {
    const d = write(shape);
    if (!this.animate) return this.#add(z, `<path d="${d}" fill="${color}"/>${then ? this.#inside(d, then) : ''}`);
    const lines = pulls.map((points) => {
      const { start, time } = this.#pull(points, color, pace);
      return `<path d="${write([points.slice(1).map((p, i) => [...points[i], ...p])], false)}" ${this.when(start, time)}/>`;
    });
    if (then) then = this.dry(then);
    this.#add(z, this.#inside(d, `<g fill="none" stroke="${color}" stroke-width="${n(width, 1)}" stroke-linecap="${cap}" stroke-linejoin="round">${lines.join('')}</g>${then}`));
  }

  /** Paint that only takes on top of another shape, like a second color in the lower half of the letters. */
  within(z, shape, paint) {
    const before = this.layers.length;
    paint();
    const inner = this.layers.splice(before).map((l) => l.markup).join('');
    this.#add(z, this.#inside(write(shape), inner));
  }

  #inside(d, markup) {
    // The same outline is often used by several layers: it is written once.
    let clip = this.clips.indexOf(d);
    if (clip < 0) clip = this.clips.push(d) - 1;
    return `<g clip-path="url(#${this.id}${clip})">${markup}</g>`;
  }

  /** Something that shows up by itself once the last pull is dry. */
  dry(markup) {
    return this.animate ? `<g class="${this.id}f" style="animation-delay:${this.id}<${this.clock.toFixed(3)}>">${markup}</g>` : markup;
  }

  raw(z, markup) {
    this.#add(z, markup);
  }

  wait(time) {
    this.clock += time;
  }

  when(start, time) {
    return `pathLength="1" class="${this.id}p" style="animation-delay:${this.id}<${start.toFixed(3)}>;animation-duration:${this.id}<${time.toFixed(3)}>"`;
  }

  /** The whole picture, with the clock stretched to the time asked for. */
  finish(seconds, brush) {
    const defs = this.clips.length ? `<defs>${this.clips.map((d, i) => `<clipPath id="${this.id}${i}"><path d="${d}"/></clipPath>`).join('')}</defs>` : '';
    const body = this.layers.map((l, i) => [l, i]).sort((a, b) => a[0].z - b[0].z || a[1] - b[1]).map(([l]) => l.markup).join('');
    if (!this.animate) return defs + body;
    const scale = seconds / (this.clock || 1), id = this.id;
    const timed = body.replaceAll(new RegExp(`${id}<([\\d.]+)>`, 'g'), (_, t) => `${n(t * scale)}s`);
    // Without animation, or with less motion asked for, the sign is simply there, finished.
    const css = `.${id}p{stroke-dasharray:1.02 3;animation:${id}p linear backwards}@keyframes ${id}p{from{stroke-dashoffset:1.03}}.${id}f{animation:${id}f .5s backwards}@keyframes ${id}f{from{opacity:0}}`;
    const hand = brush && this.moves.length ? this.#brush(seconds, scale, brush) : { css: '', markup: '' };
    return `<style>${css}${hand.css}@media(prefers-reduced-motion:reduce){.${id}p,.${id}f,.${id}b,.${id}t{animation:none}.${id}b{opacity:0}}</style>${defs}${timed}${hand.markup}`;
  }

  /** The brush itself follows every pull, and flies from the end of one to the start of the next. */
  #brush(seconds, scale, size) {
    const id = this.id;
    const track = [], keys = [], tints = [];
    let length = 0;
    const step = (p) => {
      const q = p.map((v) => Math.round(v));
      if (track.length) length += Math.hypot(q[0] - track.at(-1)[0], q[1] - track.at(-1)[1]);
      track.push(q);
    };
    const total = this.clock;
    let color = '';
    for (const { start, time, points, color: paint } of this.moves) {
      step(points[0]);
      keys.push([start, length]);
      for (const p of simple(points, 2.5).slice(1)) step(p);
      keys.push([start + time, length]);
      if (paint !== color) { tints.push([start, paint]); color = paint; }
    }
    const percent = (t) => `${n(t / total * 100, 3)}%`;
    const frames = keys.map(([t, l]) => `${percent(t)}{offset-distance:${n(l / length * 100, 3)}%}`).join('');
    const colors = tints.map(([t, c]) => `${percent(t)}{fill:${c}}`).join('');
    const path = `M${track.map((p) => p.join(' ')).join('L')}`;
    const css = `.${id}b{display:none}@supports(offset-path:path('M0 0L1 1')){.${id}b{display:block;offset-path:path('${path}');offset-rotate:0deg;opacity:0;animation:${id}b ${n(seconds)}s linear,${id}o ${n(seconds)}s step-end}.${id}t{animation:${id}t ${n(seconds)}s step-end}}@keyframes ${id}b{${frames}}@keyframes ${id}t{${colors}}@keyframes ${id}o{0%,99.9%{opacity:1}}`;
    const s = size;
    const markup = `<g class="${id}b"><g transform="rotate(24) scale(${n(s, 3)})"><path d="M-7-46c-2-26 1-78 3-120 1-16 9-16 10 0 1 42 3 94 1 120z" fill="#e8b15a" stroke="#1b1412" stroke-width="3"/><path d="M-9-24h18l-2-24h-14z" fill="#c9ced6" stroke="#1b1412" stroke-width="3"/><path class="${id}t" d="M-9-26h18c3 12 0 20-3 28-4 3-10 3-13 0-3-8-5-16-2-28z" fill="${this.moves[0]?.color}" stroke="#1b1412" stroke-width="3"/></g></g>`;
    return { css, markup };
  }
}

/** Fewer points for the same way (Douglas and Peucker). */
function simple(points, tolerance) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0, most = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const away = length < 0.01 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length;
    if (away > most) { most = away; far = i; }
  }
  if (most < tolerance) return [a, b];
  return [...simple(points.slice(0, far + 1), tolerance).slice(0, -1), ...simple(points.slice(far), tolerance)];
}
