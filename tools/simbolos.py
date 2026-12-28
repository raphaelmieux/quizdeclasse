#!/usr/bin/env python3
"""Desenha os símbolos das trilhas em pontos: python3 tools/simbolos.py (precisa de numpy e Pillow).
Círculo com triângulo e escudo nas regulares; tarja de três partes nas avançadas, 1,5 vez a largura do círculo."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

LADO, F = 218.98, 6
def curva(p, *cs):  # curvas relativas, como no SVG de origem
    pts, (x, y) = [p], p
    for a, b, c, d, e, f in cs:
        for t in np.linspace(0, 1, 24)[1:]:
            u = 1 - t
            pts.append((x + 3*u*u*t*a + 3*u*t*t*c + t**3*e, y + 3*u*u*t*b + 3*u*t*t*d + t**3*f))
        x, y = x + e, y + f
    return pts
TRIANGULO = [(38.73, 52.15), (179.83, 52.15), (179.83, 73.99), (109.14, 195.78), (38.73, 73.99)]
ESCUDO = curva((146.43, 109.78), (5.64, -11.02, 7.45, -30.85, 7.45, -30.85), (0, 0, -13.5, 4.04, -22.33, 4.04), (-8.83, 0, -22.28, -4.04, -22.28, -4.04),
               (0, 0, -14.14, 4.19, -23.38, 4.04), (-8.46, -.14, -21.25, -4.04, -21.25, -4.04), (0, 0, 1.81, 19.81, 7.42, 30.84), (8.76, 17.3, 37.19, 33.07, 37.19, 33.07), (0, 0, 28.38, -15.74, 37.18, -33.06))

def circulo(n):  # 0 fora, 1 cor, 2 dourado
    lado = round(LADO * F)
    im = Image.new('L', (lado, lado)); d = ImageDraw.Draw(im)
    d.ellipse((0, 0, lado, lado), fill=1)
    d.polygon([(x * F, y * F) for x, y in TRIANGULO], fill=2); d.polygon([(x * F, y * F) for x, y in ESCUDO], fill=1)
    a, e, m = np.array(im), lado / n, np.zeros((n, n), int)
    for y in range(n):
        for x in range(n // 2):
            s = a[int(y*e):int((y+1)*e), int(x*e):int((x+1)*e)]
            if (s > 0).mean() >= .5: m[y, x] = m[y, n-1-x] = 1 if (s == 1).mean() + (s == 0).mean() >= .5 else 2
    return m
def tarja(l, a):
    m = np.ones((a, l), int); m[:, l//3:l - l//3] = 2
    return m
def pintar(m):  # K contorno, c cor, l luz, s sombra, o dourado, e dourado escuro, h dourado claro
    p = np.pad(m, 1); linhas = []
    for y in range(p.shape[0]):
        l = ''
        for x in range(p.shape[1]):
            cima, esq, baixo, dir_ = v = [p[j, i] if 0 <= j < p.shape[0] and 0 <= i < p.shape[1] else 0 for j, i in ((y-1, x), (y, x-1), (y+1, x), (y, x+1))]
            if p[y, x] == 0: l += 'K' if any(v) else '.'
            elif p[y, x] == 1: l += 'K' if 2 in v else 'l' if 0 in (cima, esq) else 's' if 0 in (baixo, dir_) else 'c'
            else: l += 'e' if cima == 1 else 'h' if baixo == 1 else 'o'
        linhas.append(l)
    return linhas

d = {'p': circulo(22), 'm': circulo(38), 'g': circulo(56), 'pa': tarja(33, 11), 'ma': tarja(57, 19), 'ga': tarja(84, 28)}
corpo = ',\n'.join(f'  {k}: {json.dumps(pintar(m))}' for k, m in d.items())
(Path(__file__).resolve().parent.parent / 'js/simbolos.js').write_text(f'// Gerado por tools/simbolos.py: não editar.\n// p, m e g são os tamanhos; com "a", a tarja das classes avançadas.\nexport const SIMBOLOS = {{\n{corpo},\n}};\n')
