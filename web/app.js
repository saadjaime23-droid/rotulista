import { BENDS, LETTERS, paint, styles, unknown } from '../src/index.js';
import { link, options, order, read } from './order.js';
import { SHAPES, en, es } from './text.js';

const t = document.documentElement.lang === 'es' ? es : en;
const $ = (s) => document.querySelector(s);
const form = $('#order'), wall = $('#wall'), scrub = $('#scrub');
const SECONDS = 9;
let now = order({ ...t.first, shape: 'wide' }), playing = [], frame = 0, last = -1;

const file = (o) => (o.name.normalize('NFD').replace(/[̀-ͯ|]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'sign');

/** Puts the sign on the wall, finished or with the brush about to start. */
function show(animated) {
  cancelAnimationFrame(frame);
  wall.innerHTML = paint(...options(now, { seconds: SECONDS })).replace(/ width="\d+" height="\d+"/, '');
  wall.dataset.shape = now.shape;
  watch(animated);
  $('#number').value = String(now.seed).padStart(4, '0');
  const left = unknown(now.name + now.top + now.bottom + now.price);
  $('#unknown').textContent = left.length ? t.order.unknown + left.join(' ') : '';
}

function watch(animated) {
  playing = wall.firstElementChild.getAnimations({ subtree: true });
  scrub.disabled = !playing.length;
  if (animated && playing.length) follow(performance.now() - Math.max(...playing.map((a) => a.currentTime ?? 0)));
  else { for (const a of playing) a.finish(); scrub.value = 1000; }
}

function follow(start) {
  const step = (time) => {
    const done = Math.min(1, (time - start) / 1000 / SECONDS);
    scrub.value = Math.max(0, done * 1000);
    if (done < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

function fill() {
  for (const [key, value] of Object.entries(now)) {
    if (!form.elements[key]) continue;
    form.elements[key].value = value;
  }
}

const remember = () => history.replaceState(null, '', `#${link(now)}`);

function take(o, animated = true) {
  now = order(o);
  fill();
  show(animated);
}

form.addEventListener('input', (event) => {
  const values = Object.fromEntries(new FormData(form));
  // A new pot of paint comes with the letters and the bend that suit it.
  if (event.target.name === 'style') { values.letters = styles[values.style].letters; values.bend = styles[values.style].bend; }
  now = order({ ...now, ...values });
  if (event.target.name === 'style') fill();
  show(false);
  remember();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  document.activeElement?.blur?.();
  look();
  show(true);
});
/** On a phone the order is under the wall: go up to see the brush. */
function look() {
  if (wall.getBoundingClientRect().top < 0 || wall.getBoundingClientRect().bottom > innerHeight) wall.scrollIntoView({ block: 'center' });
}

$('#again').addEventListener('click', () => show(true));
$('#other').addEventListener('click', () => { now = order({ ...now, seed: now.seed % 9999 + 1 }); show(false); remember(); });
$('#surprise').addEventListener('click', () => {
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  let i;
  do i = Math.floor(Math.random() * t.signs.length); while (i === last);
  last = i;
  const twist = Math.random() < 0.5 ? { style: any(Object.keys(styles)), letters: any(LETTERS), bend: any(BENDS) } : {};
  look();
  take({ ...t.signs[i], ...twist, shape: now.shape, seed: Math.ceil(Math.random() * 9999) });
  remember();
});

scrub.addEventListener('input', () => {
  cancelAnimationFrame(frame);
  // An animation that is over does not come back by itself: it has to be paused first.
  for (const a of playing) { a.pause(); a.currentTime = scrub.value / 1000 * SECONDS * 1000; }
});

let timer;
function toast(text) {
  $('#toast').textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => { $('#toast').textContent = ''; }, 2600);
}

function save(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

const copy = async (text) => { try { await navigator.clipboard.writeText(text); toast(t.copied); } catch { toast(t.copyFailed); } };

$('#save').addEventListener('click', () => save(new Blob([paint(...options(now, { seconds: SECONDS }))], { type: 'image/svg+xml' }), `${file(now)}.svg`));
$('#picture').addEventListener('click', async () => {
  const [w, h] = SHAPES[now.shape];
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([paint(...options(now, { animate: false }))], { type: 'image/svg+xml' }));
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 });
  canvas.getContext('2d').drawImage(image, 0, 0, w * 2, h * 2);
  URL.revokeObjectURL(image.src);
  canvas.toBlob((blob) => save(blob, `${file(now)}.png`), 'image/png');
});
$('#link').addEventListener('click', () => { remember(); copy(location.href); });
for (const button of document.querySelectorAll('[data-copy]')) button.addEventListener('click', () => copy($(`#${button.dataset.copy}`).textContent));

addEventListener('hashchange', () => { const o = read(location.hash); if (o) { take(o); $('#shop').scrollIntoView(); } });

// The first sign comes with the page and is already being painted.
const asked = read(location.hash);
if (asked) take(asked);
else { fill(); watch(true); }
