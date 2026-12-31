/** Any CSS color. */
type Color = string;
type Letters = 'ranchera' | 'cursiva' | 'gorda' | 'veloz' | 'adornada' | 'pincel';
type Bend = 'straight' | 'arch' | 'rise' | 'bulge' | 'crown' | 'valley' | 'wave' | 'grow';
type StyleName = 'taqueria' | 'mercado' | 'marisqueria' | 'estetica' | 'vulcanizadora' | 'paleteria' | 'pulqueria' | 'baile';
type Picture = 'taco' | 'chicken' | 'fish' | 'popsicle' | 'jug' | 'coffee' | 'concha' | 'corn' | 'watermelon' | 'chili' | 'scissors' | 'tire' | 'guitar' | 'agave' | 'heart' | 'hand' | 'computer' | 'rocket';

export interface Style {
  /** The wall behind everything. */
  wall: Color;
  /** The band at the foot of the wall, for the text below. */
  band: Color;
  /** The thin line over the band. */
  line: Color;
  /** The two colors of the name: the main one, and the one that melts in from below. */
  name: [Color, Color];
  edge: Color;
  shade: Color;
  top: Color;
  bottom: Color;
  /** The star and the text in it. */
  burst: [Color, Color];
  letters: Letters;
  /** The letters of the small lines. */
  writing: Letters;
  bend: Bend;
}

export interface Options {
  /** The line above the name. */
  top?: string;
  /** The line below it, on the band. */
  bottom?: string;
  /** What the star says. A | starts a new line, here and in the name. */
  price?: string;
  picture?: Picture | '';
  /** One of the styles, or some colors of your own over `taqueria`. */
  style?: StyleName | Partial<Style>;
  letters?: Letters;
  bend?: Bend;
  /** 300 to 2400. @default 1200 */
  width?: number;
  /** 120 to 2400. @default 600 */
  height?: number;
  /** Without it, the sign is there, finished. @default true */
  animate?: boolean;
  /** How long the painting takes. @default 9 */
  seconds?: number;
  /** Shows the brush while it paints. @default true */
  brush?: boolean;
  /** Without a wall, only the paint is left, on whatever is behind it. @default true */
  wall?: boolean;
  /** Another number is another hand: the same sign with other slips. @default 0 */
  seed?: number;
  blend?: boolean;
  shade?: boolean;
  edge?: boolean;
  shine?: boolean;
  /** The brush tail under names that rise. @default true */
  tail?: boolean;
}

/** Paints a sign. Returns an SVG document that needs nothing else. */
export function paint(name: string, options?: Options): string;
/** One of the drawings by itself, as an SVG. */
export function drawing(name: Picture, size?: number): string;
/** The characters of a text that cannot be painted and are left out. */
export function unknown(text: string): string[];
export const styles: Record<StyleName, Style>;
export const LETTERS: Letters[];
export const BENDS: Bend[];
export const PICTURES: Picture[];
