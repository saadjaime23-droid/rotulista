// Signs from an address: https://…/El Güero.svg?top=Taquería&picture=taco&style=mercado
// For Cloudflare Workers, and for anything else that speaks Request and Response (Deno, Bun, Vercel, Netlify).
import { paint } from '../dist/rotulista.js';

const HOME = 'https://saadjaime23-droid.github.io/rotulista/';
const OFF = new Set(['0', 'false', 'no', 'off']);
const WORDS = ['top', 'bottom', 'price', 'picture', 'style', 'letters', 'bend'];
const NUMBERS = ['width', 'height', 'seconds', 'seed'];
const SWITCHES = ['wall', 'animate', 'brush', 'blend', 'shade', 'edge', 'shine', 'tail'];

export function sign(address) {
  const url = new URL(address);
  let name;
  try { name = decodeURIComponent(url.pathname.slice(1)); } catch { return null; }
  if (!/\.svg$/i.test(name)) return null;
  const ask = url.searchParams, options = {};
  for (const key of WORDS) if (ask.has(key)) options[key] = ask.get(key);
  for (const key of NUMBERS) if (ask.has(key)) options[key] = Number(ask.get(key));
  for (const key of SWITCHES) if (ask.has(key)) options[key] = !OFF.has(ask.get(key).toLowerCase());
  return paint(name.slice(0, -4), options);
}

export default {
  async fetch(request, env, context) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Only GET.', { status: 405, headers: { allow: 'GET, HEAD' } });
    // A sign never changes, so it is painted once and kept.
    const cache = globalThis.caches?.default;
    const kept = await cache?.match(request);
    if (kept) return kept;
    const svg = sign(request.url);
    if (!svg) return Response.redirect(HOME, 302);
    const response = new Response(svg, {
      headers: {
        'content-type': 'image/svg+xml; charset=utf-8',
        'cache-control': 'public, max-age=86400, s-maxage=2592000',
        'access-control-allow-origin': '*',
        // Opened by itself in a tab, the file cannot load or run anything either.
        'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
        'x-content-type-options': 'nosniff',
      },
    });
    if (cache) context?.waitUntil(cache.put(request, response.clone()));
    return response;
  },
};
