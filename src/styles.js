// Paint. Each style is a kind of wall seen on Mexican streets: a few pots of enamel, used straight from the can.
const ink = '#17120f', white = '#fffdf6';

export const STYLES = {
  taqueria: { wall: '#ffc91f', band: '#c8161d', line: ink, name: ['#d3151c', '#8f0b16'], edge: white, shade: ink, top: '#12307a', bottom: white, burst: [white, '#c8161d'], letters: 'cursiva', writing: 'ranchera', bend: 'rise' },
  mercado: { wall: '#fbf7ea', band: '#1746a8', line: '#e0261b', name: ['#e0261b', '#ff8a00'], edge: ink, shade: '#1746a8', top: '#1746a8', bottom: '#ffd21c', burst: ['#ffd21c', '#d3151c'], letters: 'ranchera', writing: 'pincel', bend: 'arch' },
  marisqueria: { wall: '#12a5bd', band: '#0c2f6b', line: white, name: [white, '#ffd84a'], edge: '#0c2f6b', shade: '#0c2f6b', top: '#ffe04d', bottom: white, burst: ['#ff5a36', white], letters: 'gorda', writing: 'ranchera', bend: 'wave' },
  estetica: { wall: '#ff8fbd', band: '#6b1f8f', line: white, name: ['#7a1fa0', '#d61a7f'], edge: white, shade: '#3c0f57', top: '#5b157c', bottom: white, burst: [white, '#7a1fa0'], letters: 'adornada', writing: 'cursiva', bend: 'bulge' },
  vulcanizadora: { wall: '#fbf7ea', band: ink, line: '#e0261b', name: ['#1746a8', '#0a1f57'], edge: ink, shade: '#e0261b', top: '#e0261b', bottom: '#ffd21c', burst: ['#ffd21c', ink], letters: 'veloz', writing: 'veloz', bend: 'grow' },
  paleteria: { wall: '#f4488f', band: '#fff3b8', line: white, name: [white, '#8fe8f2'], edge: '#7c1250', shade: '#7c1250', top: '#ffe45c', bottom: '#c2185f', burst: ['#2bb7c4', white], letters: 'pincel', writing: 'pincel', bend: 'crown' },
  pulqueria: { wall: '#0f6b46', band: '#ffc83a', line: '#ffc83a', name: ['#ffd24d', '#f08a1c'], edge: '#3a0d10', shade: '#0a3324', top: white, bottom: '#0b4a31', burst: ['#d3151c', white], letters: 'adornada', writing: 'cursiva', bend: 'valley' },
  baile: { wall: '#fbf7ea', band: '#e4178a', line: '#e4178a', name: ['#e4178a', '#5a1fb0'], edge: ink, shade: '#17a7c9', top: '#17120f', bottom: white, burst: ['#ffe21c', '#5a1fb0'], letters: 'veloz', writing: 'ranchera', bend: 'valley' },
};
