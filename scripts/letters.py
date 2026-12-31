#!/usr/bin/env python3
"""Turns the open typefaces into small files of outlines that the painter can bend. Run it only to add or change one:

    pip install fonttools brotli uharfbuzz
    python3 scripts/letters.py ranchera 'Ranchers' path/to/font.woff2 path/to/OFL.txt
"""
import io, json, shutil, sys
import uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

CHARS = " !\"#$%&'()*+,-./0123456789:;=?@ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz¡¿°½ÀÁÂÃÄÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜàáâãäçèéêëìíîïñòóôõöùúûü–’“”·•ßÅåÆæØøŒœÝýÿ€£¥_<>[]«»—“”‘"
name, title, source, licence = sys.argv[1:5]
font = TTFont(source)
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
scale = 1000 / font['head'].unitsPerEm
r = lambda v: round(v * scale)
out = {}
for char in dict.fromkeys(CHARS):
    if ord(char) not in cmap:
        continue
    pen = DecomposingRecordingPen(glyphs)
    glyphs[cmap[ord(char)]].draw(pen)
    d = ''
    for command, points in pen.value:
        if command == 'moveTo': d += 'M'; pts = points
        elif command == 'lineTo': d += 'L'; pts = points
        elif command == 'curveTo': d += 'C'; pts = points
        elif command == 'qCurveTo':
            if points[-1] is None:
                # A closed shape with no point on the line itself: start halfway between two of them.
                points = points[:-1]
                start = tuple((a + b) / 2 for a, b in zip(points[-1], points[0]))
                d += f'M{r(start[0])} {-r(start[1])}'
                points = (*points, start)
            # A run of quadratic curves: the points between them are implied.
            for i in range(len(points) - 1):
                c, e = points[i], points[i + 1]
                if i < len(points) - 2: e = ((c[0] + e[0]) / 2, (c[1] + e[1]) / 2)
                d += f'Q{r(c[0])} {-r(c[1])} {r(e[0])} {-r(e[1])}'
            continue
        else: d += 'Z'; continue
        d += ' '.join(f'{r(x)} {-r(y)}' for x, y in pts)
    out[char] = [r(glyphs[cmap[ord(char)]].width), d.replace(' -', '-')]

buffer = io.BytesIO(); font.flavor = None; font.save(buffer)
shaper = hb.Font(hb.Face(buffer.getvalue()))
def width(text):
    b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
    hb.shape(shaper, b, {'kern': True, 'liga': False, 'clig': False, 'calt': False, 'dlig': False})
    return sum(p.x_advance for p in b.glyph_positions)
single = {c: width(c) for c in out}
kerning = {}
for a in out:
    for b in out:
        k = r(width(a + b) - single[a] - single[b])
        # Small corrections are lost in a painted sign, and so are the ones around signs like @ or %.
        # An accent does not change where a letter sits, so only plain letters are kept.
        if abs(k) >= 14 and (a + b).replace('.', '').replace(',', '').replace('-', '').isalnum() and (a + b).isascii(): kerning[a + b] = k
os2 = font['OS/2']
data = {'name': name, 'cap': r(getattr(os2, 'sCapHeight', 0) or 700), 'letters': out, 'kerning': kerning}
with open(f'src/letters/{name}.js', 'w') as f:
    f.write(f"// The outlines of {title}, an open typeface. Its licence is in {name}-LICENSE.txt. Made by scripts/letters.py.\n")
    f.write('export default ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
shutil.copy(licence, f'src/letters/{name}-LICENSE.txt')
print(name, len(out), 'letters', len(kerning), 'pairs', 'cap', data['cap'], 'missing', ''.join(c for c in CHARS if c not in out))
