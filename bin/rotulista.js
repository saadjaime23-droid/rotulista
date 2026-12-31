#!/usr/bin/env node
// npx rotulista "El Güero" --top Taquería --picture taco > sign.svg
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { BENDS, LETTERS, PICTURES, paint, styles, unknown } from '../src/index.js';

const text = { type: 'string' }, flag = { type: 'boolean' };
const help = `Usage: rotulista <name> [options] > sign.svg

  --top <text>       The line above the name
  --bottom <text>    The line below it
  --price <text>     What the star says. A | starts a new line, also in the name
  --picture <name>   ${PICTURES.slice(0, 9).join(', ')},
                     ${PICTURES.slice(9).join(', ')}
  --style <name>     ${Object.keys(styles).join(', ')}
  --letters <name>   ${LETTERS.join(', ')}
  --bend <name>      ${BENDS.join(', ')}
  --width, --height  In pixels, 1200 by 600 if you do not say
  --seconds <n>      How long the painting takes, 9 if you do not say
  --seed <n>         Another number is another hand
  --no-wall          Only the paint, on whatever is behind it
  --no-brush         It paints itself without the brush
  --still            Already finished, without animation
  --out <file>       Write a file instead of printing it`;

function stop(message) {
  console.error(message);
  process.exit(1);
}

let args;
try {
  args = parseArgs({ allowPositionals: true, options: { top: text, bottom: text, price: text, picture: text, style: text, letters: text, bend: text, width: text, height: text, seconds: text, seed: text, out: { type: 'string', short: 'o' }, 'no-wall': flag, 'no-brush': flag, still: flag, help: { type: 'boolean', short: 'h' } } });
} catch (error) { stop(`${error.message}\n\n${help}`); }
const { values: o, positionals } = args;
const name = positionals.join(' ').trim();
if (o.help) { console.log(help); process.exit(0); }
if (!name) stop(help);
for (const [key, list] of Object.entries({ picture: PICTURES, style: Object.keys(styles), letters: LETTERS, bend: BENDS })) {
  if (o[key] !== undefined && !list.includes(o[key])) stop(`There is no ${key} called "${o[key]}". There are ${list.join(', ')}.`);
}
for (const key of ['width', 'height', 'seconds', 'seed']) {
  if (o[key] !== undefined && !Number.isFinite(Number(o[key]))) stop(`--${key} is a number.`);
}
const missing = unknown([name, o.top, o.bottom, o.price].filter(Boolean).join(''));
if (missing.length) console.error(`Left out, because these letters have no outline here: ${missing.join(' ')}`);
const { out, still, 'no-wall': bare, 'no-brush': alone, help: _, ...rest } = o;
const svg = paint(name, { ...rest, seed: Number(o.seed ?? 0), animate: !still, wall: !bare, brush: !alone });
if (out) { fs.writeFileSync(out, svg); console.error(`${out}, ${Math.ceil(svg.length / 1024)} KB`); } else console.log(svg);
