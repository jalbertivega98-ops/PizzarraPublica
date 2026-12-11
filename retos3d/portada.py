#!/usr/bin/env python3
"""portada.py <fotograma.jpg> <salida.png> "LINEA 1" "LINEA 2 (roja)" "NÚMERO GRANDE" "subtexto" """
import sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
src, out, l1, l2, big, sub = sys.argv[1:7]
F = __file__.rsplit('/', 1)[0] + '/fonts/'
im = Image.open(src).convert('RGB').resize((1080, 1920))
im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.15)).enhance(1.05)
d = ImageDraw.Draw(im, 'RGBA')
# tapa el HUD del vídeo con un degradado oscuro arriba
for y in range(0, 900):
    a = int(250 * min(1, max(0, (900 - y) / 300))); d.line([(0, y), (1080, y)], fill=(8, 9, 12, a))
B = lambda s: ImageFont.truetype(F + 'InterDisplay-Black.otf', s)
X = lambda s: ImageFont.truetype(F + 'InterDisplay-ExtraBold.otf', s)
def ctext(y, s, f, fill, stroke=8):
    w = d.textlength(s, font=f); x = (1080 - w) / 2
    d.text((x, y + 10), s, font=f, fill=(0, 0, 0, 160), stroke_width=stroke, stroke_fill=(0, 0, 0, 160))
    d.text((x, y), s, font=f, fill=fill, stroke_width=stroke, stroke_fill=(0, 0, 0))
def fit(s, font, maxw, size):
    while d.textlength(s, font=font(size)) > maxw and size > 40: size -= 4
    return font(size)
ctext(150, l1, fit(l1, B, 980, 150), (255, 255, 255))
ctext(330, l2, fit(l2, B, 980, 150), (255, 75, 75))
ctext(560, big, fit(big, B, 1000, 170), (255, 216, 74), 10)
f = X(56); w = d.textlength(sub, font=f)
d.rounded_rectangle([(1080 - w) / 2 - 34, 790, (1080 + w) / 2 + 34, 880], 22, fill=(255, 75, 75, 240))
d.text(((1080 - w) / 2, 800), sub, font=f, fill='white')
im.save(out); print('ok', out)
