<div align="center">

[![Rotulista: a hand pointing at the name, painted stroke by stroke by a brush](docs/sign.svg)](https://saadjaime23-droid.github.io/rotulista/)

**A Mexican sign painter for your words.** What you get is an SVG that paints itself, like the one above.

[**Order a sign**](https://saadjaime23-droid.github.io/rotulista/) · [Español](README.es.md)

</div>

| | | |
| --- | --- | --- |
| ![Taquería El Güero](docs/tacos.svg) | ![Bug repair, El Debugger](docs/debugger.svg) | ![Mezcal, One Last One](docs/mezcal.svg) |
| ![Haircuts, Crazy Scissors](docs/scissors.svg) | ![Seafood, The Castaway](docs/castaway.svg) | ![Ice pops, Tía Lupe](docs/lupe.svg) |

## Put one in your README

1. [Order it on the page](https://saadjaime23-droid.github.io/rotulista/) and press **Save the sign**.
2. Put the file in your repository.
3. Add `[![my-project](sign.svg)](https://saadjaime23-droid.github.io/rotulista/)`. The link tells people who painted it. Take it off if you prefer.

There is no server behind it. The file has no script and loads no typeface, so it works anywhere an image does.

![Writing an order on the page, choosing a drawing and the colours, and watching the brush](docs/demo.gif)

## From the terminal

With Node 20 or newer:

```sh
npx github:saadjaime23-droid/rotulista "El Güero" \
  --top "Taquería" --price "3 x|\$50" --picture taco > sign.svg
```

`--help` lists everything you can ask for.

## In your code

```js
import { paint } from './rotulista.js';

const svg = paint('El Güero', {
  top: 'Taquería',
  bottom: 'Pastor, suadero y tripa',
  price: '3 x|$50',
  picture: 'taco',
  style: 'mercado',
});
```

It is one function that returns a string, and it runs in the browser, in Node, Deno, Bun or a worker. No dependencies. Take [`dist/rotulista.js`](dist/rotulista.js), 176 KB compressed: nearly all of it is the outlines of six typefaces. If you only need a few signs, save the SVG files and leave the library out of your site.

### From an address

If you would rather paste an address than save a file, [`worker/`](worker/index.js) is a small server for Cloudflare Workers. Painting a sign for the first time takes some tens of milliseconds of processor, which can be more than the free plan gives to a request. After that it comes from the cache.

```sh
npx wrangler deploy --config worker/wrangler.jsonc
```

Then `![](https://rotulista.your-name.workers.dev/El%20Güero.svg?top=Taquería&picture=taco)` is a sign. It takes the same options.

### Options

| Option | By default | What it does |
| --- | --- | --- |
| `top`, `bottom` | none | The small lines. The one below gets a band of its own. |
| `price` | none | The text in the star. A <code>&#124;</code> starts a new line, here and in the name. |
| `picture` | none | One of the drawings below. |
| `style` | `'taqueria'` | `taqueria` `mercado` `marisqueria` `estetica` `vulcanizadora` `paleteria` `pulqueria` `baile`, or an object with [your own colours](src/styles.js). |
| `letters` | by style | `ranchera` `cursiva` `gorda` `veloz` `adornada` `pincel` |
| `bend` | by style | `straight` `arch` `rise` `bulge` `crown` `valley` `wave` `grow` |
| `width`, `height` | `1200`, `600` | Tall signs put the drawing under the name. |
| `wall` | `true` | `false` leaves only the paint, for any background, light or dark. |
| `animate` | `true` | `false` gives the finished sign. |
| `seconds` | `9` | How long it takes to paint. |
| `brush` | `true` | `false` hides the brush. |
| `seed` | `0` | Another number is another hand: other slips, other wall, the drawing on the other side. |
| `blend`, `shade`, `edge`, `shine`, `tail` | `true` | Each coat of paint, in case you want to skip one. |

The alphabet is the Latin one, with accents. `unknown(text)` tells you which characters would be left out.

![The eighteen drawings and their names](docs/pictures.svg)

`drawing('taco')` gives you one of them by itself.

## How it works

- **The letters** are outlines, not text. Each one gets a hair of tilt and size, and then the whole line [is bent](src/lettering.js) between two curves, one for its top and one for its bottom.
- **The shade** is what the letter would sweep if you pushed it down and to the right. [The curves are cut](src/path.js) exactly where the light side turns into the dark one, so it comes out smooth and light instead of being thirty copies of the letter.
- **The brush** is real in the sense that matters: [every coat is a wide line](src/board.js) that goes up and down inside the outline, and the animation only decides how much of that line is there. The brush you see runs along those same lines, with one CSS `offset-path`.
- **The star** looks for the corner where it covers the least.

People who asked their system for less motion get the finished sign, also inside an image.

## Alternatives

If you want any text to write itself in handwriting, look at [Tegaki](https://github.com/gkurt/tegaki). For a line that types itself, [Readme Typing SVG](https://github.com/DenverCoder1/readme-typing-svg), and for banners with waves and gradients, [capsule-render](https://github.com/kyechan99/capsule-render): both work from an address, without saving a file. This one only knows how to paint signs.

## The real ones

A *rotulista* paints the signs of taco stands, tire shops and markets straight onto the wall, by eye. In 2022 a borough of Mexico City had the signs on [some 1,500 street stalls](https://www.publimetro.com.mx/noticias/2022/05/24/cuauhtemoc-que-le-paso-a-los-rotulos-de-puestos-y-que-tuvo-que-ver-sandra-cuevas/) painted over in white, and people organised to defend them.

This is a tribute, and no sign painter's work was copied for it. If you have a wall, call one.

## From the same street

[papel-picado](https://github.com/saadjaime23-droid/papel-picado), paper banners that move with the wind · [alebrijes](https://github.com/saadjaime23-droid/alebrijes), a creature for each name · [azulejos](https://github.com/saadjaime23-droid/azulejos), a wall of Mexican tile for each name

## Help

New drawings and colours are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to make one.

[MIT](LICENSE) © Jaime Saad. The signs you make are yours, for anything. The letters come from typefaces with the OFL licence, [each with its own](src/letters): Ranchers, Oleo Script, Shrikhand, Racing Sans One, Sansita Swashed and Boogaloo. Built with help from AI.
