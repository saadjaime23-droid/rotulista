// Uses the website as a person would, in the browser given as an argument.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'playwright';

const name = process.argv[2] ?? 'chromium';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((request, response) => {
  let file = path.join('site', path.normalize(new URL(request.url, 'http://x').pathname));
  if (file.endsWith(path.sep) || file === 'site') file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { response.writeHead(404).end(); return; }
  response.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'text/plain' }).end(fs.readFileSync(file));
}).listen(0);
const address = `http://127.0.0.1:${server.address().port}/`;
fs.mkdirSync('pictures', { recursive: true });
const browser = await playwright[name].launch(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {});

/** Width and height of a PNG, and how much it weighs. */
const measure = (file) => { const data = fs.readFileSync(file); return [data.readUInt32BE(16), data.readUInt32BE(20), data.length]; };

for (const [device, viewport] of [['desktop', { width: 1280, height: 800 }], ['phone', { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(address);
  const sign = () => page.locator('#wall svg').getAttribute('aria-label');
  assert.match(await sign(), /Rotulista/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is wider than the screen');

  // The brush is on its way, and the slider under the wall goes with it.
  await page.waitForTimeout(1500);
  const under = await page.inputValue('#scrub');
  assert.ok(under > 50 && under < 700, `the slider is at ${under}`);
  const brush = () => page.evaluate(() => { const b = [...document.querySelectorAll('#wall svg > g')].at(-1).getBoundingClientRect(); return [b.x, b.y]; });
  const before = await brush();
  await page.waitForTimeout(400);
  assert.notDeepEqual(await brush(), before, 'the brush does not move');
  await page.locator('#wall').screenshot({ path: `pictures/${name}-${device}-painting.png` });

  // Half way, by hand: some letters are there and some are not.
  await page.locator('#scrub').evaluate((range) => { range.value = 300; range.dispatchEvent(new Event('input')); });
  await page.waitForTimeout(200);
  await page.locator('#wall').screenshot({ path: `pictures/${name}-${device}-half.png` });

  await page.fill('#order [name=name]', 'La Güera');
  await page.fill('#order [name=price]', '$9|');
  await page.locator('#order [name=style][value=marisqueria]').check({ force: true });
  await page.locator('#order [name=picture][value=fish]').check({ force: true });
  assert.match(await sign(), /La Güera/);
  assert.equal(await page.locator('#order [name=letters]:checked').inputValue(), 'gorda');
  assert.equal(await page.inputValue('#scrub'), '1000');
  await page.waitForTimeout(300);
  await page.locator('#wall').screenshot({ path: `pictures/${name}-${device}-done.png` });
  const hash = await page.evaluate(() => location.hash);
  assert.match(hash, /c=marisqueria/);

  await page.fill('#order [name=top]', '日本');
  assert.match(await page.locator('#unknown').innerText(), /日 本/);
  await page.fill('#order [name=top]', 'Mariscos');
  assert.equal(await page.locator('#unknown').innerText(), '');

  const download = async (button, end) => {
    const [saved] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
    const file = `pictures/${name}-${device}-saved.${end}`;
    await saved.saveAs(file);
    return [saved.suggestedFilename(), file];
  };
  const [svgName, svgFile] = await download('#save', 'svg');
  assert.equal(svgName, 'la-guera.svg');
  assert.match(fs.readFileSync(svgFile, 'utf8'), /^<svg.*offset-path/s);
  const [pngName, pngFile] = await download('#picture', 'png');
  const [width, height, weight] = measure(pngFile);
  assert.deepEqual([pngName, width, height], ['la-guera.png', 2400, 1200]);
  assert.ok(weight > 80_000, `the picture weighs ${weight}`);

  await page.click('#surprise');
  assert.notEqual(await page.evaluate(() => location.hash), hash);
  await page.click('#other');
  await page.click('#order [type=submit]');

  // One of the signs of the street goes to the order.
  await page.locator('.signs a').nth(1).click();
  await page.waitForFunction(() => /Debugger/.test(document.querySelector('#wall svg').getAttribute('aria-label')));
  assert.equal(await page.inputValue('#order [name=name]'), 'El Debugger');

  // Somebody opens a link, and then a broken one.
  for (const [link, expected] of [[hash, /La Güera/], ['#n=%E0%A4%A&c=constructor', /./], ['#use', /Rotulista/]]) {
    const other = await browser.newPage({ viewport });
    other.on('pageerror', (error) => errors.push(`${link}: ${error}`));
    await other.goto(address + link);
    assert.match(await other.locator('#wall svg').getAttribute('aria-label'), expected);
    await other.close();
  }

  // The saved file inside of an <img>, the way a README shows it, some seconds later.
  await page.setContent(`<body style="margin:0"><img id="s" width="800" height="400" src="data:image/svg+xml;base64,${fs.readFileSync(svgFile).toString('base64')}">`);
  await page.waitForTimeout(3000);
  await page.locator('#s').screenshot({ path: `pictures/${name}-${device}-readme.png` });

  // With less motion asked for, everything is there from the start.
  const calm = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  await calm.goto(address);
  assert.equal(await calm.evaluate(() => document.querySelector('#wall svg').getAnimations({ subtree: true }).length), 0);
  await calm.screenshot({ path: `pictures/${name}-${device}-page.png`, fullPage: true });
  await calm.close();
  assert.deepEqual(errors, []);
  await page.close();
}
console.log(`${name} ${browser.version()}: all good.`);
await browser.close();
server.close();
