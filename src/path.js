// Outlines as lists of numbers, so that they can be bent, given a shadow and followed by a brush.
// A shape is a list of closed contours. A contour is a list of pieces: 4 numbers for a straight
// line, 6 for a quadratic curve, 8 for a cubic one. Every piece starts where the last one ended.

/** Reads the small set of commands the letters and pictures use: M L Q C Z, all absolute. */
export function parse(d, closed = true) {
  const contours = [];
  let contour, x = 0, y = 0, x0 = 0, y0 = 0;
  const end = () => {
    if (closed && contour?.length && Math.hypot(x - x0, y - y0) > 0.01) contour.push([x, y, x0, y0]);
    if (contour?.length) contours.push(contour);
    contour = [];
  };
  for (const [, command, numbers] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (numbers.match(/-?[\d.]+/g) ?? []).map(Number);
    if (command === 'Z') { end(); x = x0; y = y0; continue; }
    if (command === 'M') { if (contour?.length) end(); contour = []; [x, y] = [x0, y0] = n; continue; }
    const step = { L: 2, Q: 4, C: 6 }[command];
    for (let i = 0; i < n.length; i += step) {
      const piece = [x, y, ...n.slice(i, i + step)];
      x = piece.at(-2); y = piece.at(-1);
      contour.push(piece);
    }
  }
  if (contour?.length) end();
  return contours;
}

export function at(p, t) {
  const s = 1 - t;
  if (p.length === 4) return [s * p[0] + t * p[2], s * p[1] + t * p[3]];
  if (p.length === 6) return [s * s * p[0] + 2 * s * t * p[2] + t * t * p[4], s * s * p[1] + 2 * s * t * p[3] + t * t * p[5]];
  const a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t;
  return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]];
}

/** The part of a piece between two moments, by cutting it twice. */
export function part(p, from, to) {
  if (to < 1) p = cut(p, to)[0];
  if (from > 0) p = cut(p, from / to)[1];
  return p;
}

function cut(p, t) {
  let row = [];
  for (let i = 0; i < p.length; i += 2) row.push([p[i], p[i + 1]]);
  const left = [row[0]], right = [row.at(-1)];
  while (row.length > 1) {
    row = row.slice(1).map((b, i) => [row[i][0] + (b[0] - row[i][0]) * t, row[i][1] + (b[1] - row[i][1]) * t]);
    left.push(row[0]);
    right.unshift(row.at(-1));
  }
  return [left.flat(), right.flat()];
}

/** Moves a shape through any smooth bend. Long pieces are cut first, so that they can follow it. */
export function bend(shape, move, longest = 40) {
  return shape.map((contour) => contour.flatMap((p) => {
    const length = Math.hypot(p.at(-2) - p[0], p.at(-1) - p[1]);
    const pieces = Math.max(1, Math.ceil(length / longest));
    return Array.from({ length: pieces }, (_, i) => {
      const q = part(p, i / pieces, (i + 1) / pieces);
      if (q.length > 4) {
        const out = [];
        for (let j = 0; j < q.length; j += 2) out.push(...move(q[j], q[j + 1]));
        return out;
      }
      const a = move(q[0], q[1]), b = move(q[2], q[3]), m = move((q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (Math.hypot(m[0] - mx, m[1] - my) < 0.25) return [...a, ...b];
      return [...a, 2 * m[0] - mx, 2 * m[1] - my, ...b];
    });
  }));
}

/** Points along a contour, close enough together to measure it or to walk on it. */
export function walk(contour, gap = 5) {
  const points = [[contour[0][0], contour[0][1]]];
  for (const p of contour) {
    const steps = Math.max(1, Math.ceil(Math.hypot(p.at(-2) - p[0], p.at(-1) - p[1]) / gap));
    for (let i = 1; i <= steps; i++) points.push(at(p, i / steps));
  }
  return points;
}

export function area(contour) {
  let sum = 0;
  const points = walk(contour, 20);
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i], [u, v] = points[(i + 1) % points.length];
    sum += x * v - u * y;
  }
  return sum / 2;
}

/** Which way round the outside of a shape goes: 1 or -1. */
export const turn = (shape) => Math.sign(shape.map(area).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0)) || 1;

export function bounds(shape) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const contour of shape) for (const [x, y] of walk(contour, 30)) {
    box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
  }
  return box;
}

/** Where a curve runs exactly along a direction: there the side in the light becomes the side in shadow. */
function turns(p, dx, dy) {
  const cross = (i) => (p[i + 2] - p[i]) * dy - (p[i + 3] - p[i + 1]) * dx;
  if (p.length === 4) return [];
  if (p.length === 6) {
    const a = cross(0), b = cross(2);
    return [a / (a - b)];
  }
  const a = cross(0), b = cross(2), c = cross(4);
  const A = a - 2 * b + c, B = 2 * (b - a);
  if (Math.abs(A) < 1e-9) return [-a / B];
  const root = Math.sqrt(B * B - 4 * A * a);
  return [(-B - root) / (2 * A), (-B + root) / (2 * A)];
}

/** Everything a shape would sweep if it were pushed in one direction, without the shape itself. */
export function sweep(shape, dx, dy) {
  const side = turn(shape);
  const out = [];
  for (const contour of shape) {
    // Neighbouring pieces on the same side are swept together, so that no hair-thin gap is left between them.
    let run = [];
    const runs = [];
    for (const p of contour) {
      const cuts = [0, ...turns(p, dx, dy).filter((t) => t > 0.001 && t < 0.999).sort((a, b) => a - b), 1];
      for (let i = 1; i < cuts.length; i++) {
        const q = part(p, cuts[i - 1], cuts[i]);
        const [ax, ay] = at(q, 0.499), [bx, by] = at(q, 0.501);
        const front = side * ((by - ay) * dx - (bx - ax) * dy) > 1e-7;
        if (front) run.push(q);
        else if (run.length) { runs.push(run); run = []; }
      }
    }
    if (run.length) {
      const first = runs[0]?.[0];
      if (first && first[0] === contour[0][0] && first[1] === contour[0][1]) runs[0] = [...run, ...runs[0]];
      else runs.push(run);
    }
    for (const pieces of runs) {
      const moved = pieces.map((p) => p.map((v, i) => v + (i % 2 ? dy : dx)));
      const back = moved.reverse().map((p) => { const q = []; for (let i = p.length - 2; i >= 0; i -= 2) q.push(p[i], p[i + 1]); return q; });
      const end = pieces.at(-1), start = pieces[0];
      out.push([...pieces, [end.at(-2), end.at(-1), back[0][0], back[0][1]], ...back, [start[0] + dx, start[1] + dy, start[0], start[1]]]);
    }
  }
  return out;
}

const written = new WeakMap();

/** Writes numbers as short as they can be: one decimal, relative to the last point. */
export function write(shape, closed = true) {
  if (!closed) return text(shape, false);
  if (!written.has(shape)) written.set(shape, text(shape, true));
  return written.get(shape);
}

function text(shape, closed) {
  let d = '', x = 0, y = 0;
  const round = (v) => Math.round(v * 10) / 10;
  const short = (v) => String(round(v)).replace(/^(-?)0\./, '$1.');
  const list = (values) => values.map(short).reduce((s, v) => s + (s && v[0] !== '-' ? ' ' : '') + v, '');
  for (const contour of shape) {
    const [sx, sy] = [round(contour[0][0]), round(contour[0][1])];
    d += `M${list([sx, sy])}`;
    [x, y] = [sx, sy];
    for (const p of contour) {
      const ex = round(p.at(-2)), ey = round(p.at(-1));
      if (p.length === 4) {
        if (ex === x && ey === y) continue;
        d += ex === x ? `v${short(ey - y)}` : ey === y ? `h${short(ex - x)}` : `l${list([ex - x, ey - y])}`;
      } else d += (p.length === 6 ? 'q' : 'c') + list(p.slice(2).map((v, i) => v - (i % 2 ? y : x)));
      [x, y] = [ex, ey];
    }
    if (closed) { d += 'z'; [x, y] = [sx, sy]; }
  }
  return d;
}

/** A smooth line through points, for lines that are painted and not filled. */
export function smooth(points) {
  if (points.length < 3) return [points.slice(1).map((p, i) => [...points[i], ...p])];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const pieces = [];
  let from = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const to = i === points.length - 2 ? points[i + 1] : mid(points[i], points[i + 1]);
    pieces.push([...from, ...points[i], ...to]);
    from = to;
  }
  return [pieces];
}

export const measure = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
