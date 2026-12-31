#!/usr/bin/env node
// Makes dist/rotulista.js, the one file people use, and the website in site/.
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { drawing } from '../src/index.js';
import { page, signs, sitemap } from '../web/page.js';
import { KEY } from './indexnow.js';

const root = new URL('../', import.meta.url);
const file = (path) => new URL(path, root);
const { version } = JSON.parse(fs.readFileSync(file('package.json'), 'utf8'));
const settings = { bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none' };
const bundle = async (entry, more) => (await build({ ...settings, entryPoints: [fileURLToPath(file(entry))], ...more })).outputFiles[0].text;

export const library = () => bundle('src/index.js', { banner: { js: `/*! rotulista ${version} | MIT | https://github.com/saadjaime23-droid/rotulista */` } });

export async function site(out = file('site/')) {
  const js = await library();
  const size = `${Math.ceil(gzipSync(js).length / 1024)} KB`;
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(new URL('es/', out), { recursive: true });
  const put = (name, content) => fs.writeFileSync(new URL(name, out), content);
  put('index.html', page('en'));
  put('es/index.html', page('es'));
  put('app.js', await bundle('web/app.js'));
  put('rotulista.js', js);
  put('style.css', fs.readFileSync(file('web/style.css')));
  put('icon.svg', drawing('hand'));
  fs.mkdirSync(new URL('signs/', out));
  for (const lang of ['en', 'es']) for (const [name, svg] of Object.entries(signs(lang))) put(`signs/${name}`, svg);
  put('sitemap.xml', sitemap(new Date().toISOString().slice(0, 10)));
  put(`${KEY}.txt`, KEY);
  put('google08c8985f578916e9.html', 'google-site-verification: google08c8985f578916e9.html');
  fs.cpSync(file('web/fonts'), new URL('fonts/', out), { recursive: true });
  if (fs.existsSync(file('docs/social-preview.png'))) fs.cpSync(file('docs/social-preview.png'), new URL('social-preview.png', out));
  return { js, size };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { js, size } = await site();
  fs.mkdirSync(file('dist/'), { recursive: true });
  fs.writeFileSync(file('dist/rotulista.js'), js);
  console.log(`dist/rotulista.js: ${size} compressed. The website is in site/.`);
}
