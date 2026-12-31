#!/usr/bin/env node
// Paints the signs that the README shows.
import fs from 'node:fs';
import { drawing, paint, PICTURES } from '../src/index.js';

const put = (name, svg) => { fs.writeFileSync(new URL(`../docs/${name}.svg`, import.meta.url), svg); console.log(`docs/${name}.svg ${Math.ceil(svg.length / 1024)} KB`); };

put('sign', paint('Rotulista', { top: 'Hand-painted signs', bottom: 'For your README, your site or your taco stand', price: 'Free!', picture: 'hand', seed: 427, seconds: 8 }));
put('sign-es', paint('Rotulista', { top: 'Rótulos a mano', bottom: 'Para tu README, tu página o tu puesto de tacos', price: '¡Gratis!', picture: 'hand', seed: 427, seconds: 8 }));
const small = { width: 900, height: 500, seconds: 7 };
put('tacos', paint('El Güero', { ...small, top: 'Taquería', bottom: 'Pastor, suadero y tripa', price: '3 x|$50', picture: 'taco', style: 'mercado' }));
put('debugger', paint('El Debugger', { ...small, top: 'Bug repair', bottom: 'While you wait', price: '$5', picture: 'computer', style: 'vulcanizadora' }));
put('mezcal', paint('One Last One', { ...small, top: 'Mezcal', bottom: 'And then we go', picture: 'agave', style: 'pulqueria', seed: 2 }));
put('scissors', paint('Crazy Scissors', { ...small, top: 'Haircuts', bottom: 'Cut, colour and gossip', price: '$80', picture: 'scissors', style: 'estetica' }));
put('castaway', paint('The Castaway', { ...small, top: 'Seafood', bottom: 'Ceviche for one', price: 'Today', picture: 'fish', style: 'marisqueria', seed: 5 }));
put('lupe', paint('Tía Lupe', { ...small, top: 'Ice pops', bottom: 'Mango, lime and tears', price: '$15', picture: 'popsicle', style: 'paleteria', seed: 3 }));
// The same street in Spanish, for README.es.md.
put('es-modem', paint('El Módem', { ...small, top: 'Cíber', bottom: 'Internet, copias y consejos', price: '$10|la hora', picture: 'computer', style: 'vulcanizadora' }));
put('es-ultima', paint('La Última', { ...small, top: 'Mezcalería', bottom: 'Y nos vamos', picture: 'agave', style: 'pulqueria', seed: 2 }));
put('es-tijeras', paint('Tijeras Locas', { ...small, top: 'Estética', bottom: 'Corte, tinte y chisme', price: '$80', picture: 'scissors', style: 'estetica' }));
put('es-naufrago', paint('El Náufrago', { ...small, top: 'Mariscos', bottom: 'Ceviche para uno', price: 'Hoy', picture: 'fish', style: 'marisqueria', seed: 5 }));
put('es-lupe', paint('Tía Lupe', { ...small, top: 'Paletería', bottom: 'De mango, limón y llanto', price: '$15', picture: 'popsicle', style: 'paleteria', seed: 3 }));
put('bare', paint('my-project', { wall: false, width: 1000, height: 300, seconds: 6, style: 'pulqueria', seed: 4 }));
put('pictures', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 360" width="1080" height="360" role="img" aria-label="${PICTURES.join(', ')}"><path d="M0 0H1080V360H0z" fill="#ffc91f"/>${PICTURES.map((p, i) => drawing(p, 88).replace('<svg ', `<svg x="${16 + (i % 9) * 120}" y="${34 + Math.floor(i / 9) * 164}" `).replace(/ role="img" aria-label="[^"]*"/, '') + `<text x="${60 + (i % 9) * 120}" y="${152 + Math.floor(i / 9) * 164}" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="17" fill="#17120f">${p}</text>`).join('')}</svg>`);
