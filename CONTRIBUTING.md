# Contributing

Issues and pull requests are welcome in English or Spanish.

```sh
npm install     # only esbuild, to put everything in one file
npm test
npm run build   # writes dist/rotulista.js and the website in site/
npm run docs    # paints the signs of the README again
```

Commit `dist/rotulista.js` with your change. A test checks that it is up to date.

## Draw something

Every drawing is an entry in [`src/pictures.js`](src/pictures.js), in a square of 200 by 200. It is a list in the order a painter would follow, from the back to the front:

- `fill(color, path)` is flat paint with a black edge. A third number changes how thick the edge is, and 0 leaves it out.
- `line(path, width, color)` is one loose stroke.
- Paths use only `M L Q C Z`, in capitals. `oval()` and `petal()` help.

Eight to twelve things are plenty. If it does not read from across the street, it has too many. Add its name in both languages in [`web/text.js`](web/text.js) and in `src/types.d.ts`.

Draw it yourself. Do not copy a sign painter's work, a logo or a character that belongs to somebody.

## Mix a colour

A style is a line in [`src/styles.js`](src/styles.js). Real signs use few pots of paint: one for the wall, two for the name, one for the shade, and the edge in white or black.

## Add letters

`scripts/letters.py` takes the outlines out of a typeface with an open licence. It has to look good filled, with an edge and a shade, so thick ones work best.
