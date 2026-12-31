import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as everything from '../src/index.js';
import { library, site } from '../scripts/build.js';
import { recent } from '../scripts/indexnow.js';
import { LETTERS, PICTURES, paint, styles } from '../src/index.js';
import { link, options, order, read } from '../web/order.js';
import { LOTS, SHAPES, en, es } from '../web/text.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const text = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');

test('dist/rotulista.js is the one that the code gives', async () => {
  assert.ok(text('dist/rotulista.js') === await library(), 'run npm run build');
  const { paint: built } = await import(pathToFileURL(path.join(root, 'dist/rotulista.js')));
  assert.ok(built('El Güero', { picture: 'taco' }) === paint('El Güero', { picture: 'taco' }));
});

test('the website is complete', async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'rotulista-'));
  await site(pathToFileURL(`${out}${path.sep}`));
  for (const page of ['index.html', 'es/index.html']) {
    const html = fs.readFileSync(path.join(out, page), 'utf8');
    assert.doesNotMatch(html, /undefined|\[object|NaN/);
    for (const [, file] of html.matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g)) {
      const target = path.join(out, path.dirname(page), file);
      assert.ok(fs.existsSync(target), `${page} asks for ${file}`);
    }
  }
  fs.rmSync(out, { recursive: true });
});

test('both languages say the same things', () => {
  const shape = (v) => (Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'bottom' && k !== 'price').map(([k, x]) => [k, shape(x)])) : typeof v);
  assert.deepEqual(shape(es), shape(en));
  assert.deepEqual(Object.keys(en.pictures), PICTURES);
  for (const t of [en, es]) for (const s of [...t.signs, t.first, t.use.sample]) {
    const o = order(s);
    assert.equal(o.picture, s.picture);
    assert.equal(o.style, s.style);
    if (s.letters) assert.equal(o.letters, s.letters);
  }
});

test('the street has no gaps, six walls wide or two', () => {
  assert.equal(LOTS.length, en.signs.length);
  const size = { big: [2, 2], wide: [2, 1], tall: [1, 2], square: [1, 1] };
  for (const columns of [6, 2]) {
    // The way a browser places them with grid-auto-flow: dense.
    const taken = new Set();
    for (const lot of LOTS) {
      const [w, h] = size[lot];
      const fits = (x, y) => x + w <= columns && Array.from({ length: w * h }, (_, i) => `${x + i % w},${y + Math.floor(i / w)}`).every((c) => !taken.has(c));
      place: for (let y = 0; ; y++) for (let x = 0; x < columns; x++) if (fits(x, y)) { for (let i = 0; i < w * h; i++) taken.add(`${x + i % w},${y + Math.floor(i / w)}`); break place; }
    }
    const rows = Math.max(...[...taken].map((c) => Number(c.split(',')[1]))) + 1;
    assert.equal(taken.size, rows * columns, `there is a gap with ${columns} columns`);
  }
});

test('an order survives the trip in a link', () => {
  const o = order({ name: 'El Güero & Co|2', top: 'Ñ', bottom: '100% #1', price: '3 x|$50', picture: 'taco', style: 'baile', letters: 'gorda', bend: 'wave', shape: 'tall', seed: 77 });
  assert.deepEqual(read(`#${link(o)}`), o);
  assert.equal(read('#use'), null);
  assert.equal(read(''), null);
  const odd = read('#n=x&d=constructor&c=__proto__&l=toString&f=hasOwnProperty&s=valueOf&o=-1e99');
  assert.deepEqual([odd.picture, odd.style, odd.shape, odd.seed], ['', 'taqueria', 'wide', 1]);
  assert.ok(LETTERS.includes(odd.letters));
  assert.equal(options(o)[1].width, SHAPES.tall[0]);
});

test('the command writes a sign, and explains itself when it cannot', () => {
  const run = (...args) => spawnSync(process.execPath, [path.join(root, 'bin/rotulista.js'), ...args], { encoding: 'utf8' });
  const good = run('El', 'Güero', '--top', 'Taquería', '--picture', 'taco', '--still', '--seed', '3');
  assert.equal(good.status, 0);
  assert.ok(good.stdout.trim() === paint('El Güero', { top: 'Taquería', picture: 'taco', animate: false, seed: 3 }), 'the command paints another sign');
  const file = path.join(os.tmpdir(), `rotulista-${process.pid}.svg`);
  assert.equal(run('x', '-o', file, '--no-wall').status, 0);
  assert.match(fs.readFileSync(file, 'utf8'), /^<svg/);
  fs.rmSync(file);
  assert.match(run('x', '--style', 'nope').stderr, new RegExp(Object.keys(styles).join(', ')));
  assert.match(run('x', '--width', 'wide').stderr, /--width is a number/);
  assert.match(run('日本').stderr, /日 本/);
  assert.equal(run().status, 1);
  assert.equal(run('--help').status, 0);
});

test('the package carries what it needs and nothing else', () => {
  const [{ files }] = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' }));
  const names = files.map((f) => f.path);
  for (const name of ['bin/rotulista.js', 'dist/rotulista.js', 'src/types.d.ts', 'LICENSE', ...LETTERS.map((l) => `src/letters/${l}-LICENSE.txt`)]) assert.ok(names.includes(name), `${name} is missing`);
  assert.ok(!names.some((name) => /^(docs|web|site|test|scripts)\//.test(name)));
});

test('only pages that changed lately are announced', () => {
  const day = (ago) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10);
  assert.deepEqual(recent(`<loc>https://a/</loc><lastmod>${day(1)}</lastmod><loc>https://b/</loc><lastmod>${day(9)}</lastmod>`), ['https://a/']);
});

test('the type declarations name everything the library exports', () => {
  const written = fs.readFileSync(new URL('../src/types.d.ts', import.meta.url), 'utf8');
  for (const name of Object.keys(everything)) assert.match(written, new RegExp(`export (function|const|class) ${name}\\b`), `${name} has no type`);
});
