#!/usr/bin/env python3
"""Desenha as artes de divulgação: python3 tools/divulgar.py (só o banner do link: python3 tools/divulgar.py banner. Precisa de numpy, Pillow, segno, fonttools e brotli)."""
import io, json, re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
import modelos as m
from arte import bordas, ceu, chao, desenhar, ondas, papel, rasgo
from iso import Cena

RAIZ = Path(__file__).resolve().parent.parent
SITE = 'https://raphaelmieux.github.io/quizdeclasse/'
L, A, E = 480, 270, 4  # a arte nasce em 480 x 270 e cada ponto vira 4 x 4
TINTA, OURO = '#35180c', '#fbba00'
CORES = ['0a4da3', 'c9102f', '00855a', '7a716d', '960a56', 'eac600']

FIG = {
    'pinheiro': (m.pinheiro, 1.9), 'claro': (lambda: m.pinheiro('#4fae54'), 1.6), 'arvore': (m.arvore, 1.8), 'macieira': (lambda: m.arvore('#58b04a', '#ff4f4a'), 1.8),
    'barraca': (m.barraca, 1.7), 'arbusto': (lambda: m.arbusto(flor='#ff8fb0'), 1.4), 'flores': (m.flores, 1.3), 'brancas': (lambda: m.flores('#fff6e6'), 1.3),
    'cogumelos': (m.cogumelos, 1.3), 'pedras': (m.pedras, 1.3), 'tronco': (m.tronco, 1.4), 'toco': (m.toco, 1.4), 'bandeira': (lambda: m.bandeira(q=.1), 1.6),
    'fogueira': (lambda: m.lenha().grupo(m.chamas(.2, .9)), 1.7),
    **{c: ((lambda c: lambda: m.bloco('#' + c, False, 12.4))(c), 1.45) for c in CORES},
}
def figura(n):
    if n.startswith(('nuvem', 'ave', 'borboleta', 'capim')): img, pe = desenhar(n, 0); return n, img, pe
    if n.startswith('tigre'):
        e = float(n.split('-')[1]); pe = (int(45 * e), int(62 * e)); return n, Cena().grupo(m.tigre(True), giro=-29).render(int(130 * e), int(80 * e), pe, e), pe
    f, e = FIG[n]; pe = (70, 120); return n, Cena(luz=.5 if n in CORES else .36).grupo(f()).render(210, 160, pe, e), pe


def letras(texto, dot, cor, volta=1):
    """texto na fonte do título: cada ponto da letra vira dot x dot, com contorno e degrau embaixo"""
    f = io.BytesIO(); t = TTFont(RAIZ / 'fonts/pressstart.woff2'); t.flavor = None; t.save(f); f.seek(0); fonte = ImageFont.truetype(f, 8)
    k = Image.new('1', (len(texto) * 8 + 2, 14)); d = ImageDraw.Draw(k); d.fontmode = '1'; d.text((1, 3), texto, 1, fonte); k = k.crop(k.getbbox())
    k = k.resize((k.width * dot, k.height * dot), 0); b = 3 * volta; g = 4 * volta
    im = Image.new('RGBA', (k.width + 2 * b, k.height + 2 * b + g))
    for y in range(0, 2 * b + g + 1):
        for x in range(0, 2 * b + 1): im.paste(TINTA, (x, y), k)
    im.paste(cor, (b, b), k)
    return im


class Quadro:
    def __init__(s, figs, chao_y):
        s.figs, s.chao = figs, chao_y + 7; s.im = Image.fromarray(ceu(['#7cc8f5', '#a9e1ff', '#d6f2ff', '#fff0d2'], chao_y + 14, L)).convert('RGBA')
        fundo = Image.new('RGBA', (L, A)); fundo.paste(s.im); s.im = fundo
        t = chao('campo'); topo = Image.fromarray(bordas('campo', t)[1]); t = Image.fromarray(t)
        for x in range(-16, L, 112):
            for y in range(chao_y + 7, A, 56): s.im.paste(t, (x, y))
            s.im.alpha_composite(topo, (max(x, 0), chao_y), (max(-x, 0), 0))
    def por(s, n, x, y):
        img, pe = s.figs[n]; g = Image.new('RGBA', (L, A)); g.paste(Image.fromarray(img), (int(x - pe[0]), int(y - pe[1]))); a = np.array(g); c = a[:s.chao]; c[c[..., 3] < 200] = 0; s.im.alpha_composite(Image.fromarray(a))  # sombra só no chão
    def todas(s, lista):
        for n, x, y in sorted(lista, key=lambda i: i[2]): s.por(n, x, y)
    def escrever(s, im, cx, y): s.im.alpha_composite(im, (int(cx - im.width / 2), int(y))); return y + im.height
    def titulo(s, cx, y, dot):
        s.escrever(letras('Classe', dot, OURO), cx, y + dot * 7 + 25); s.escrever(letras('Quiz', dot, OURO), cx, y)
        s.escrever(letras('de', 2, '#ffffff'), cx, y + dot * 7 + 8)
    def salvar(s, nome):
        im = s.im.convert('RGB').quantize(256, dither=0).resize((L * E, A * E), 0); im.save(RAIZ / 'img' / nome, optimize=True); print(nome, im.size, (RAIZ / 'img' / nome).stat().st_size // 1024, 'KB')


def banner():
    """a imagem que acompanha o link nas redes: 1200 x 630, com o essencial no quadrado do meio, porque alguns apps cortam os lados"""
    l, a, e = 400, 210, 3; js = (RAIZ / 'js/sprites.js').read_text(); tab = lambda n: json.loads(re.search(rf'const {n} = (.*?);', js)[1])
    SP, IL, CE = tab('SPRITES'), tab('ILHAS'), tab('CENAS'); abrir = lambda n: Image.open(RAIZ / f'img/{n}.png').convert('RGBA'); folha, ilhas = abrir('arte'), abrir('ilhas')
    im = Image.new('RGBA', (l, a)); im.paste(Image.fromarray(ceu(['#7cc8f5', '#a9e1ff', '#d6f2ff', '#fff0d2', '#ffe0b8'], 60, l)).convert('RGBA'))
    mar, onda = Image.fromarray(chao('mar')), Image.fromarray(ondas('mar'))
    for x in range(-8, l, 112):
        for y in range(52, a, 56): im.paste(mar, (x, y))
        for y in range(52, a, 112): im.alpha_composite(onda, (max(x, 0), y), (max(-x, 0), 0))
    def colar(g, x, y): c = Image.new('RGBA', (l, a)); c.paste(g, (int(x), int(y))); im.alpha_composite(c)
    def por(n, x, y): X, Y, w, h, px, py = SP[n][:6]; colar(folha.crop((X, Y, X + w, Y + h)), x - px, y - py)
    def ilha(n, x, y): X, w, h = IL[n]; colar(ilhas.crop((X, 0, X + w, h)), x - w // 2, y - h // 2)
    for n, x, y in (('nuvem0', 34, 26), ('nuvem1', 372, 22), ('nuvem1', 88, 14)): por(n, x, y)
    ilha('floresta-g', 44, 88); ilha('montanha-g', 356, 86)
    # o mapa rasgado atrás do letreiro
    x0, y0, w, h = 98, 14, 204, 130; r = Image.fromarray(rasgo((240, 217, 168, 255), (122, 82, 38, 255))); g = Image.new('RGBA', (w + 12, h + 12)); k = Image.fromarray(papel())
    for x in range(0, w, 192):
        for y in range(0, h, 192): g.paste(k.crop((0, 0, min(192, w - x), min(192, h - y))), (6 + x, 6 + y))
    for t in range(0, w, 48): n = min(48, w - t); g.paste(r.crop((6, 0, 6 + n, 6)), (6 + t, 0)); g.paste(r.crop((6, 54, 6 + n, 60)), (6 + t, h + 6))
    for t in range(0, h, 48): n = min(48, h - t); g.paste(r.crop((0, 6, 6, 6 + n)), (0, 6 + t)); g.paste(r.crop((54, 6, 60, 6 + n)), (w + 6, 6 + t))
    for x, y in ((0, 0), (54, 0), (0, 54), (54, 54)): g.paste(r.crop((x, y, x + 6, y + 6)), (x and w + 6, y and h + 6))
    s = Image.new('RGBA', g.size, (53, 24, 12, 70)); s.putalpha(g.getchannel('A').point(lambda v: 70 if v > 200 else 0)); colar(s, x0 - 6, y0 - 2); colar(g, x0 - 6, y0 - 6)
    ilha('deserto-g', 32, 172); ilha('rio-g', 368, 172)
    for n, x, y in (('peixe', 118, 202), ('boia', 284, 203)): por(n, x, y)
    w, h, fx, fy = CE['inicio']; x, y = 200 - w // 2, a - h + 8; colar(abrir('inicio').crop((0, 0, w, h)), x, y); por('chama-p', x + fx, y + fy)
    colar(abrir('logo'), 200 - 86, 2)
    im = im.convert('RGB').quantize(256, dither=0).resize((l * e, a * e), 0); f = RAIZ / 'img/banner.png'; im.save(f, optimize=True); print(f.name, im.size, f.stat().st_size // 1024, 'KB')


def telao(figs):
    import segno
    q = Quadro(figs, 170)
    for n, x, y in (('nuvem0', 272, 62), ('nuvem1', 452, 30), ('nuvem1', 12, 40)): q.por(n, x, y)
    q.todas([('pinheiro', 14, 196), ('claro', 268, 196), ('macieira', 446, 206), ('arbusto', 290, 214)])
    # placa com o QR Code: 6 pontos da arte por módulo e a margem branca de 4 módulos
    qr = segno.make(SITE, error='l', micro=False, boost_error=False); k = np.array([list(r) for r in qr.matrix], bool); print('QR versão', qr.version, k.shape)
    k = np.pad(k, 4); lado = len(k) * 6; x0, y0 = 18, 14; d = ImageDraw.Draw(q.im)
    for x in (x0 + 30, x0 + lado - 42): d.rectangle((x - 1, y0 + lado, x + 13, y0 + lado + 24), TINTA); d.rectangle((x + 1, y0 + lado, x + 11, y0 + lado + 22), '#8a4b1d')
    d.rectangle((x0 - 7, y0 - 7, x0 + lado + 6, y0 + lado + 10), TINTA); d.rectangle((x0 - 5, y0 - 5, x0 + lado + 4, y0 + lado + 4), '#c18010'); d.rectangle((x0 - 5, y0 + lado + 5, x0 + lado + 4, y0 + lado + 8), '#8a4b1d')
    p = Image.fromarray(np.where(k[..., None], (0x35, 0x18, 0x0c), (255, 255, 255)).astype(np.uint8)).resize((lado, lado), 0); q.im.paste(p, (x0, y0))
    q.todas([('fogueira', 432, 250), ('tigre-1.9', 352, 254), ('flores', 285, 258), ('cogumelos', 466, 262), ('brancas', 14, 264), ('capim', 120, 266), ('capim', 392, 262), ('capim', 300, 236)])
    q.titulo(364, 7, 4); y = q.escrever(letras('Aponte', 2, '#ffffff'), 364, 109); q.escrever(letras('a câmera', 2, '#ffffff'), 364, y + 1)
    q.salvar('telao-qrcode.png')


if __name__ == '__main__':
    banner()
    if 'banner' not in sys.argv:
        with ProcessPoolExecutor() as ex: figs = {n: (i, p) for n, i, p in ex.map(figura, [*FIG, 'nuvem0', 'nuvem1', 'ave', 'capim', 'tigre-1.9'])}
        telao(figs)
