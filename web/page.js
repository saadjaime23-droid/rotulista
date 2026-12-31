import { BENDS, LETTERS, PICTURES, drawing, paint, styles } from '../src/index.js';
import { BENDS as edges } from '../src/lettering.js';
import { link, options, order } from './order.js';
import { LOTS, REPO, SHAPES, SITE, en, es } from './text.js';

/** The little picture of a bend: the space between its top and its bottom. */
function curve(name) {
  const at = (side) => Array.from({ length: 13 }, (_, i) => `${(3 + i * 3.5).toFixed(1)} ${(4 + edges[name](i / 12)[side] * 18).toFixed(1)}`);
  return `<svg viewBox="0 0 48 26" aria-hidden="true"><path d="M${at(0).join('L')}L${at(1).reverse().join('L')}Z"/></svg>`;
}

const letterSample = (letters) => paint('Ra', { wall: false, animate: false, letters, bend: 'straight', width: 420, height: 300, shine: false, blend: false, style: { ...styles.vulcanizadora, name: ['#1c3f9e', '#1c3f9e'], edge: '#fffdf2', shade: '#d3151c' } }).replace(/ role="img" aria-label="[^"]*"><title>[^<]*<\/title>/, ' aria-hidden="true">');

const swatch = (name) => { const s = styles[name]; return `<svg viewBox="0 0 48 36" aria-hidden="true"><path d="M0 0H48V36H0z" fill="${s.wall}"/><path d="M0 26H48V36H0z" fill="${s.band}"/><path d="M8 7H36V21H8z" transform="translate(3 3)" fill="${s.shade}"/><path d="M8 7H36V21H8z" fill="${s.name[0]}" stroke="${s.edge}" stroke-width="2"/><path d="M9 14H35V20H9z" fill="${s.name[1]}"/></svg>`; };

const LOT = { wide: [1200, 600], big: [900, 900], square: [700, 700], tall: [560, 1120] };

/** The signs of the page, as files. */
export function signs(lang) {
  const t = lang === 'es' ? es : en;
  const files = Object.fromEntries(t.signs.map((s, i) => { const [width, height] = LOT[LOTS[i]]; return [`${lang}-${i + 1}.svg`, paint(...options(order(s), { seconds: 7, width, height }))]; }));
  files[`${lang}-readme.svg`] = paint(...options(order({ ...t.use.sample, shape: 'banner' }), { seconds: 7 }));
  files[`${lang}-thanks.svg`] = paint(t.craft.thanks, { wall: false, width: 1000, height: 640, style: 'pulqueria', letters: 'cursiva', bend: 'rise', picture: undefined, seconds: 6, seed: 2 });
  const word = { width: 640, height: 400, bend: 'straight', letters: 'cursiva', animate: false, seed: 3 };
  const coats = ['blend', 'shade', 'edge', 'shine'];
  for (let i = 0; i < 5; i++) files[`${lang}-coat-${i + 1}.svg`] = paint(lang === 'es' ? 'Rico' : 'Yum', { ...word, style: 'taqueria', ...Object.fromEntries(coats.map((c, k) => [c, k < i])) });
  return files;
}

export function page(lang) {
  const t = lang === 'es' ? es : en;
  const base = lang === 'es' ? '../' : '';
  const here = lang === 'es' ? `${SITE}es/` : SITE;
  const other = lang === 'es' ? { to: '../', code: 'en' } : { to: 'es/', code: 'es' };
  const first = order({ ...t.first, shape: 'wide' });
  const html = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const field = (key, max) => `<label class="line"><span>${t.order[key]}</span><input name="${key}" type="text" maxlength="${max}" value="${html(first[key])}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label>`;
  const choice = (key, list, legend) => `<fieldset class="${key}"><legend>${legend}</legend><div>${list.map(([value, label, look]) => `<label title="${label}"><input type="radio" name="${key}" value="${value}" aria-label="${label}"${first[key] === value ? ' checked' : ''}>${look}</label>`).join('')}</div></fieldset>`;
  const readme = `[![${t.use.sample.name}](sign.svg)](${SITE})`;
  const terminal = `npx github:saadjaime23-droid/rotulista "${t.use.sample.name}" \\\n  --top "${t.use.sample.top}" --bottom "${t.use.sample.bottom}" \\\n  --picture rocket --style mercado > sign.svg`;
  const code = `import { paint } from './rotulista.js';\n\nconst svg = paint('El Güero', {\n  top: 'Taquería',\n  price: '3 x|$50',\n  picture: 'taco',\n});`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${t.description}">
<meta name="theme-color" content="#1b3fa6">
<link rel="canonical" href="${here}">
<link rel="alternate" hreflang="en" href="${SITE}">
<link rel="alternate" hreflang="es" href="${SITE}es/">
<link rel="alternate" hreflang="x-default" href="${SITE}">
<meta property="og:type" content="website">
<meta property="og:title" content="${t.heading}">
<meta property="og:description" content="${t.description}">
<meta property="og:url" content="${here}">
<meta property="og:image" content="${SITE}social-preview.png">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}icon.svg" type="image/svg+xml">
<link rel="preload" href="${base}fonts/ranchers.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}style.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Rotulista', description: t.description, url: here, applicationCategory: 'DesignApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, inLanguage: lang, author: { '@type': 'Person', name: 'Jaime Saad', url: 'https://github.com/saadjaime23-droid' } })}</script>
</head>
<body>
<header>
  <nav><a href="${REPO}">GitHub</a><a href="${other.to}" hreflang="${other.code}" lang="${other.code}">${t.language}</a></nav>
  <h1>${t.heading}</h1>
  <p class="lead">${t.lead}</p>
</header>
<main>
<section class="shop" id="shop">
  <div class="job">
    <div class="wall" id="wall">${paint(...options(first)).replace(/ width="\d+" height="\d+"/, '')}</div>
    <div class="time"><button type="button" id="again" aria-label="${t.again}" title="${t.again}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V1L6 6l6 5V7a5.5 5.5 0 1 1-5.5 5.5h-2A7.5 7.5 0 1 0 12 5z"/></svg></button><input type="range" id="scrub" min="0" max="1000" value="1000" aria-label="${t.scrub}"></div>
    <div class="row">
      <button type="button" class="main" id="save">${t.save}<small>${t.saveHint}</small></button>
      <button type="button" id="picture">${t.picture}<small>${t.pictureHint}</small></button>
      <button type="button" id="link">${t.link}</button>
    </div>
  </div>
  <form class="note" id="order" autocomplete="off">
    <div class="top"><h2>${t.order.heading}</h2><p>${t.order.number} <output id="number">0427</output></p></div>
    ${field('name', 60)}
    ${field('top', 60)}
    ${field('bottom', 90)}
    ${field('price', 24)}
    <p id="unknown" role="status"></p>
    ${choice('picture', [['', t.order.none, '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 9l22 22M31 9L9 31" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'], ...PICTURES.map((p) => [p, t.pictures[p], drawing(p, 40).replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"')])], t.order.picture)}
    ${choice('style', Object.keys(styles).map((s) => [s, s[0].toUpperCase() + s.slice(1), swatch(s)]), t.order.style)}
    ${choice('letters', LETTERS.map((l) => [l, l[0].toUpperCase() + l.slice(1), letterSample(l)]), t.order.letters)}
    ${choice('bend', BENDS.map((b) => [b, t.order.bends[b], curve(b)]), t.order.bend)}
    ${choice('shape', Object.entries(SHAPES).map(([s, [w, h]]) => [s, t.order.shapes[s], `<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M${(24 - w / 60).toFixed(1)} ${(17 - h / 75).toFixed(1)}h${(w / 30).toFixed(1)}v${(h / 37.5).toFixed(1)}h-${(w / 30).toFixed(1)}z"/></svg>`]), t.order.shape)}
    <div class="row"><button type="submit" class="main">${t.order.paint}</button><button type="button" id="surprise">${t.order.surprise}</button><button type="button" id="other">${t.order.other}</button></div>
  </form>
  <noscript><p>${t.noscript}</p></noscript>
</section>
<section class="street" id="street">
  <div class="words"><h2>${t.street.heading}</h2><p>${t.street.lead}</p></div>
  <div class="signs">${t.signs.map((s, i) => { const lot = LOTS[i], [w, h] = LOT[lot], o = order({ ...s, shape: lot === 'big' ? 'square' : lot }); return `<a href="#${html(link(o))}" class="${lot}"><img src="${base}signs/${lang}-${i + 1}.svg" width="${w}" height="${h}" loading="lazy" alt="${html([s.top, s.name, s.bottom, s.price.replace('|', ' ')].filter(Boolean).join('. '))}"></a>`; }).join('')}</div>
</section>
<section class="steps">
  <div class="words"><h2>${t.steps.heading}</h2><p>${t.steps.lead}</p></div>
  <ol>${t.steps.list.map(([name, text], i) => `<li><img src="${base}signs/${lang}-coat-${i + 1}.svg" width="640" height="400" loading="lazy" alt=""><h3>${name}</h3><p>${text}</p></li>`).join('')}</ol>
</section>
<section class="use" id="use">
  <div><h2>${t.use.heading}</h2><p>${t.use.lead}</p>
    <div class="code"><h3>${t.use.readme}</h3><p>${t.use.file}</p><pre tabindex="0"><code id="readme">${html(readme)}</code></pre><button type="button" data-copy="readme">${t.use.copy}</button></div>
  </div>
  <div class="hub"><p class="path"><span>${t.use.mock[0]}</span> / <b>${t.use.mock[1]}</b></p><div><p class="file">README.md</p><img src="${base}signs/${lang}-readme.svg" width="${SHAPES.banner[0]}" height="${SHAPES.banner[1]}" loading="lazy" alt="${html(t.use.sample.name)}"><p>${t.use.mock[2]}</p></div></div>
  <div class="code"><h3>${t.use.terminal}</h3><pre tabindex="0"><code id="terminal">${html(terminal)}</code></pre><button type="button" data-copy="terminal">${t.use.copy}</button></div>
  <div class="code"><h3>${t.use.code}</h3><pre tabindex="0"><code id="code">${html(code)}</code></pre><button type="button" data-copy="code">${t.use.copy}</button></div>
  <p class="more"><a href="${REPO}${lang === 'es' ? '/blob/main/README.es.md#opciones' : '#options'}">${t.use.more}</a></p>
</section>
<section class="craft"><div class="words"><h2>${t.craft.heading}</h2>${t.craft.text.map((p) => `<p>${p}</p>`).join('')}</div><img src="${base}signs/${lang}-thanks.svg" width="1000" height="640" loading="lazy" alt="${t.craft.thanks.replace('|', ' ')}"></section>
</main>
<footer><p>${t.foot} <a href="${REPO}">${t.code}</a></p><p>${t.made}</p></footer>
<p id="toast" role="status"></p>
<script type="module" src="${base}app.js"></script>
</body>
</html>
`;
}

export const sitemap = (date) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${['', 'es/'].map((path) => `<url><loc>${SITE}${path}</loc><lastmod>${date}</lastmod><xhtml:link rel="alternate" hreflang="en" href="${SITE}"/><xhtml:link rel="alternate" hreflang="es" href="${SITE}es/"/></url>`).join('\n')}
</urlset>
`;
