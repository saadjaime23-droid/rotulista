<div align="center">

[![Rotulista: una mano que señala el nombre, pintado brochazo por brochazo](docs/sign-es.svg)](https://saadjaime23-droid.github.io/rotulista/es/)

**Un rotulista mexicano para tus palabras.** Te llevas un SVG que se pinta solo, como el de arriba.

[**Encarga un rótulo**](https://saadjaime23-droid.github.io/rotulista/es/) · [English](README.md)

</div>

| | | |
| --- | --- | --- |
| ![Taquería El Güero](docs/tacos.svg) | ![Cíber El Módem](docs/es-modem.svg) | ![Mezcalería La Última](docs/es-ultima.svg) |
| ![Estética Tijeras Locas](docs/es-tijeras.svg) | ![Mariscos El Náufrago](docs/es-naufrago.svg) | ![Paletería Tía Lupe](docs/es-lupe.svg) |

## Pon uno en tu README

1. [Encárgalo en la página](https://saadjaime23-droid.github.io/rotulista/es/) y presiona **Guardar el rótulo**.
2. Pon el archivo en tu repositorio.
3. Agrega `[![mi-proyecto](sign.svg)](https://saadjaime23-droid.github.io/rotulista/es/)`. El enlace dice quién lo pintó. Quítalo si prefieres.

No hay ningún servidor detrás. El archivo no trae scripts ni carga tipografías, así que funciona donde funcione una imagen.

![Llenar un pedido en la página, escoger dibujo y colores, y ver el pincel](docs/demo.gif)

## Desde la terminal

Con Node 20 o más nuevo:

```sh
npx github:saadjaime23-droid/rotulista "El Güero" \
  --top "Taquería" --price "3 x|\$50" --picture taco > sign.svg
```

`--help` dice todo lo que puedes pedir.

## En tu código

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

Es una función que devuelve texto, y corre en el navegador, en Node, Deno, Bun o un worker. Sin dependencias. Toma [`dist/rotulista.js`](dist/rotulista.js), 176 KB comprimido: casi todo son los contornos de seis tipografías. Si solo necesitas unos cuantos rótulos, guarda los SVG y no metas la librería en tu página.

### Desde una dirección

Si prefieres pegar una dirección en vez de guardar un archivo, [`worker/`](worker/index.js) es un servidor chiquito para Cloudflare Workers. Pintar un rótulo por primera vez toma algunas decenas de milisegundos de procesador, que pueden ser más de lo que el plan gratis le da a cada visita. Después ya sale de la memoria.

```sh
npx wrangler deploy --config worker/wrangler.jsonc
```

Entonces `![](https://rotulista.tu-nombre.workers.dev/El%20Güero.svg?top=Taquería&picture=taco)` es un rótulo. Acepta las mismas opciones.

### Opciones

| Opción | Si no dices nada | Qué hace |
| --- | --- | --- |
| `top`, `bottom` | nada | Las líneas chicas. La de abajo lleva su propia franja. |
| `price` | nada | Lo que dice la estrella. Un <code>&#124;</code> empieza otra línea, aquí y en el nombre. |
| `picture` | nada | Uno de los dibujos de abajo. |
| `style` | `'taqueria'` | `taqueria` `mercado` `marisqueria` `estetica` `vulcanizadora` `paleteria` `pulqueria` `baile`, o un objeto con [tus colores](src/styles.js). |
| `letters` | según el estilo | `ranchera` `cursiva` `gorda` `veloz` `adornada` `pincel` |
| `bend` | según el estilo | `straight` (derecha) `arch` (arco) `rise` (de subida) `bulge` (panzona) `crown` (corona) `valley` (valle) `wave` (ola) `grow` (creciente) |
| `width`, `height` | `1200`, `600` | Los rótulos altos ponen el dibujo debajo del nombre. |
| `wall` | `true` | `false` deja solo la pintura, para cualquier fondo, claro u oscuro. |
| `animate` | `true` | `false` da el rótulo ya terminado. |
| `seconds` | `9` | Cuánto tarda en pintarse. |
| `brush` | `true` | `false` esconde el pincel. |
| `seed` | `0` | Otro número es otra mano: otros descuidos, otra pared, el dibujo del otro lado. |
| `blend`, `shade`, `edge`, `shine`, `tail` | `true` | Cada pasada de pintura, por si te quieres saltar una. |

El alfabeto es el latino, con acentos. `unknown(texto)` te dice qué letras no saldrían.

![Los dieciocho dibujos y sus nombres](docs/pictures.svg)

`drawing('taco')` te da uno solo.

## Cómo funciona

- **Las letras** son contornos, no texto. Cada una sale con una pizca de inclinación y de tamaño, y luego toda la línea [se dobla](src/lettering.js) entre dos curvas, una para su parte de arriba y otra para la de abajo.
- **La sombra** es lo que barrería la letra si la empujaras hacia abajo y a la derecha. [Las curvas se cortan](src/path.js) justo donde el lado con luz se vuelve el oscuro, así que sale lisa y ligera en vez de ser treinta copias de la letra.
- **El pincel** es de verdad en lo que importa: [cada pasada es una línea ancha](src/board.js) que sube y baja dentro del contorno, y la animación solo decide cuánto de esa línea ya está. El pincel que ves corre por esas mismas líneas, con un solo `offset-path` de CSS.
- **La estrella** busca la esquina donde tape menos.

Quien le pidió menos movimiento a su sistema ve el rótulo terminado, también dentro de una imagen.

## Otras opciones

Si quieres que cualquier texto se escriba solo con letra manuscrita, mira [Tegaki](https://github.com/gkurt/tegaki). Para una línea que se escribe sola, [Readme Typing SVG](https://github.com/DenverCoder1/readme-typing-svg), y para banners con olas y degradados, [capsule-render](https://github.com/kyechan99/capsule-render): los dos funcionan con una dirección, sin guardar un archivo. Este solo sabe pintar rótulos.

## Los de verdad

Un rotulista pinta los letreros de taquerías, vulcanizadoras y mercados directo en la pared, a ojo. En 2022, una alcaldía de la Ciudad de México mandó tapar con pintura blanca los rótulos de [unos 1,500 puestos](https://www.publimetro.com.mx/noticias/2022/05/24/cuauhtemoc-que-le-paso-a-los-rotulos-de-puestos-y-que-tuvo-que-ver-sandra-cuevas/), y la gente se organizó para defenderlos.

Esto es un homenaje, y no se copió el trabajo de ningún rotulista. Si tienes una pared, llama a uno.

## De la misma calle

[papel-picado](https://github.com/saadjaime23-droid/papel-picado), banderines que se mueven con el viento · [alebrijes](https://github.com/saadjaime23-droid/alebrijes), una criatura para cada nombre · [azulejos](https://github.com/saadjaime23-droid/azulejos), una pared de azulejo mexicano para cada nombre

## Ayuda

Se aceptan dibujos y colores nuevos. [CONTRIBUTING.md](CONTRIBUTING.md) explica cómo hacer uno.

[MIT](LICENSE) © Jaime Saad. Los rótulos que hagas son tuyos, para lo que sea. Las letras vienen de tipografías con licencia OFL, [cada una con la suya](src/letters): Ranchers, Oleo Script, Shrikhand, Racing Sans One, Sansita Swashed y Boogaloo. Hecho con ayuda de IA.
