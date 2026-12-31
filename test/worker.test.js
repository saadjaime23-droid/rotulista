import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../src/index.js';
import worker from '../worker/index.js';

const get = (path, more) => worker.fetch(new Request(`https://signs.example${path}`, more));

test('an address gives the sign it describes', async () => {
  const response = await get(`/${encodeURIComponent('El Güero')}.svg?top=${encodeURIComponent('Taquería')}&price=3+x%7C%2450&picture=taco&style=mercado&seed=4&wall=no&height=400`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/svg+xml; charset=utf-8');
  assert.ok(await response.text() === paint('El Güero', { top: 'Taquería', price: '3 x|$50', picture: 'taco', style: 'mercado', seed: 4, wall: false, height: 400 }));
});

test('nothing from the address gets into the file as anything but letters', async () => {
  for (const path of ['/%3Cscript%3Ealert(1)%3C%2Fscript%3E.svg?top=%22onload%3D%22x', '/x.svg?style=%22%3E%3Cscript%3E&letters=__proto__&width=NaN&height=-5&seed=1e999&seconds=x', '/.svg', '/a/b/c.svg']) {
    const text = await (await get(path)).text();
    assert.match(text, /^<svg /);
    assert.doesNotMatch(text, /<script|" ?onload|NaN|undefined|Infinity/);
  }
});

test('anything else goes to the page', async () => {
  for (const path of ['/', '/favicon.ico', '/%E0%A4%A.svg', '/x.png']) assert.equal((await get(path)).status, 302);
  assert.equal((await get('/x.svg', { method: 'POST' })).status, 405);
});
