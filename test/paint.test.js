import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BENDS, LETTERS, PICTURES, drawing, paint, styles, unknown } from '../src/index.js';
import { bend, bounds, parse, sweep, write } from '../src/path.js';

const full = { top: 'Taquería', bottom: 'Pastor, suadero y tripa', price: '3 x|$50', picture: 'taco' };

/** A small reader of XML, enough to know that every tag closes and no id is missing. */
function check(svg) {
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|\[object/);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="/);
  const open = [];
  for (const [, close, tag, , self] of svg.replace(/<style>.*?<\/style>/s, '').matchAll(/<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g)) {
    if (close) assert.equal(open.pop(), tag);
    else if (!self) open.push(tag);
  }
  assert.deepEqual(open, []);
  const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(id), `there is no ${id}`);
  // An SVG inside an <img> cannot load anything, and nothing in here tries to.
  assert.doesNotMatch(svg, /<script|<image|<foreignObject|href=|@import|@font-face|url\((?!#)|on\w+="/);
}

test('every style, letter, bend and picture paints a sign that is whole', () => {
  for (const style of Object.keys(styles)) check(paint('El Güero', { ...full, style }));
  for (const letters of LETTERS) check(paint('Ñandú & Çelik', { letters }));
  for (const name of BENDS) check(paint('Doña Chuy', { bend: name }));
  for (const picture of PICTURES) { check(paint('Lupita', { picture, height: 1500 })); check(drawing(picture)); }
});

test('strange orders do not break anything', () => {
  for (const name of ['', '   ', '日本', '😀', '.', '|', 'a|b|c|d|e', 'W'.repeat(500), 'a '.repeat(60), '<script>alert(1)</script>', '"><img src=x onerror=alert(1)>', '__proto__']) {
    for (const more of [{}, { wall: false }, { animate: false }, { ...full, width: 1, height: 1e9 }, { picture: 'constructor', style: 'toString', letters: '__proto__', bend: 'valueOf', width: 'x', seconds: null }]) check(paint(name, more));
  }
  check(paint('x', { style: { wall: '"/><script>', name: ['red', 'url(x)"'], edge: '#123' } }));
  check(paint('x', { style: null, top: null, seed: {} }));
});

test('the same order always gives the same sign, and another seed another hand', () => {
  assert.ok(paint('Lupita', full) === paint('Lupita', full));
  assert.ok(paint('Lupita', full) !== paint('Lupita', { ...full, seed: 2 }));
});

test('two signs on one page do not share their names', () => {
  const id = (svg) => svg.match(/clipPath id="(\w+?)0"/)[1];
  assert.notEqual(id(paint('A')), id(paint('B')));
  assert.notEqual(id(paint('A')), id(paint('A', { style: 'mercado' })));
});

test('without animation there is no brush and no clock', () => {
  const still = paint('Lupita', { ...full, animate: false });
  assert.doesNotMatch(still, /<style|animation|offset-path/);
  const moving = paint('Lupita', { ...full, seconds: 5 });
  assert.match(moving, /prefers-reduced-motion:reduce/);
  assert.match(moving, /offset-path/);
  assert.doesNotMatch(paint('Lupita', { ...full, brush: false }), /offset-path/);
  // Nothing is still being painted when the time is up.
  const ends = [...moving.matchAll(/class="\w+p" style="animation-delay:([\d.]+)s;animation-duration:([\d.]+)s/g)].map(([, a, b]) => Number(a) + Number(b));
  assert.ok(ends.length > 30);
  assert.ok(Math.abs(Math.max(...ends) - 5) < 0.05, `the last pull ends at ${Math.max(...ends)}`);
});

test('a sign is small enough for a README', () => {
  assert.ok(paint('El Güero', full).length < 90_000);
  assert.ok(paint('my-project', { height: 380 }).length < 60_000);
});

test('it says what it reads, also to people who do not see it', () => {
  const svg = paint('El Güero', full);
  assert.match(svg, /role="img" aria-label="Taquería\. El Güero\. 3 x \$50\. Pastor/);
  assert.doesNotMatch(svg.match(/aria-label="([^"]*)"/)[1], /\|/);
});

test('letters it cannot paint are known beforehand', () => {
  assert.deepEqual(unknown('Łódź, Straße, Smørrebrød, Đà Nẵng, El Güero | $5 €'), []);
  assert.deepEqual(unknown('日本 Ω'), ['日', '本', 'Ω']);
});

test('the shade of a square pushed down and right is an L of two bars', () => {
  const square = parse('M0 0L10 0L10 10L0 10Z');
  const shade = sweep(square, 4, 4);
  assert.equal(shade.length, 1);
  assert.deepEqual(bounds(shade).map(Math.round), [0, 0, 14, 14]);
  // The other way round, it is still the outside that throws the shade.
  assert.deepEqual(bounds(sweep(parse('M0 0L0 10L10 10L10 0Z'), 4, 4)).map(Math.round), [0, 0, 14, 14]);
});

test('bending with a function that does nothing leaves the shape as it was', () => {
  const shape = parse('M0 0L100 0Q150 50 100 100C80 120 20 120 0 100Z');
  assert.deepEqual(bounds(bend(shape, (x, y) => [x, y])).map(Math.round), bounds(shape).map(Math.round));
  assert.match(write(shape), /^M0 0h100q50 50 0 100c-20 20-80 20-100 0v?/);
});

test('two signs on a page that differ only in their tail do not share a name', () => {
  const name = (svg) => svg.match(/@keyframes (\w+)/)[1];
  assert.notEqual(name(paint('Test', { bend: 'rise' })), name(paint('Test', { bend: 'rise', tail: false })));
  assert.equal(name(paint('Test', { bend: 'rise' })), name(paint('Test', { bend: 'rise', tail: true })));
});
