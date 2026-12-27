#!/usr/bin/env python3
"""Desenha toda a arte isométrica do jogo: python3 tools/arte.py (precisa de numpy e Pillow)."""
import base64, io, json, re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
import modelos as m
from iso import BAYER, Cena, aparar, bola, capsula, rampa, rgb

RAIZ = Path(__file__).resolve().parent.parent
NOITE = ('#2a1f66', .5)
CLASSES = {}
for i, c in re.findall(r"id: '([^']+)'[^}]*?cor: '(#\w+)'", (RAIZ / 'js/config.js').read_text()): CLASSES.setdefault(c.lower(), i)

SPRITES = {
    'pinheiro': m.pinheiro, 'pinheiro-claro': lambda: m.pinheiro('#4fae54'), 'pinheiro-neve': lambda: m.pinheiro('#3b8a68', True),
    'arvore': m.arvore, 'macieira': lambda: m.arvore('#58b04a', '#ff4f4a'), 'arvore-outono': lambda: m.arvore('#f2a13c'), 'cerejeira': lambda: m.arvore('#ffa9c6'),
    'arbusto': lambda: m.arbusto(flor='#ff8fb0'), 'arbusto-branco': lambda: m.arbusto('#6cc04a', '#fff6e6'), 'flores': m.flores, 'flores-brancas': lambda: m.flores('#fff6e6'), 'flores-azuis': lambda: m.flores('#8fb4ff'),
    'cogumelos': m.cogumelos, 'pedras': m.pedras, 'pedras-neve': lambda: m.pedras('#8f97ad', True), 'pedras-areia': lambda: m.pedras('#d99a6a'), 'pico': m.pico, 'cacto': m.cacto,
    'barraca': m.barraca, 'barraca-clara': lambda: m.barraca('#57a7e0'), 'casa': m.casa, 'casa-azul': lambda: m.casa('#fff3dc', '#4a86c8'), 'casa-verde': lambda: m.casa('#ffd9c2', '#4f9a5c'),
    'palmeira': m.palmeira, 'guardasol': m.guardasol, 'castelo': m.castelo, 'caiaque': m.caiaque, 'caiaque-verde': lambda: m.caiaque('#4fae54'), 'barco': m.barco, 'peixe': m.peixe, 'peixe-rosa': lambda: m.peixe('#ff7f8a'), 'boia': m.boia,
    'ninfeias': m.ninfeias, 'juncos': m.juncos, 'poste': m.poste, 'lampiao': m.lampiao, 'tronco': m.tronco, 'toco': m.toco, 'cerca': m.cerca, 'bandeira': m.bandeira,
}
NOTURNOS = {'n-barraca': lambda: m.barraca(luz=True), 'n-pinheiro': m.pinheiro, 'n-fogueira': lambda: m.lenha().grupo(m.chamas(1, .8)), 'n-lampiao': m.lampiao, 'n-arvore': m.arvore, 'n-toco': m.toco}
LUZES = {'n-barraca': ((26, 0, 8), .7, 34), 'n-fogueira': ((0, 0, 12), 1.1, 34), 'n-lampiao': ((3, 3, 8), .9, 22)}


def um(nome):
    """devolve (nome, imagem, x do pé, y do pé)"""
    esc, l, a, pe, op = 1, 130, 110, (50, 84), {}
    if nome in SPRITES: c = Cena().grupo(SPRITES[nome]())
    elif nome in NOTURNOS:
        c = Cena(sol=.8, tinta=NOITE).grupo(NOTURNOS[nome]())
        if nome in LUZES: c.ponto(*LUZES[nome])
    elif nome.startswith('tigre'):
        _, humor, tam = nome.split('-'); esc = {'p': 1, 'm': 1.7, 'g': 2.4}[tam]
        c = Cena().grupo(m.tigre(humor == 'feliz'), giro=-29); l, a, pe = int(110 * esc), int(60 * esc), (int(30 * esc), int(48 * esc))
        op['sombra'] = tam == 'p'
    elif nome.startswith('bloco'):
        _, cor, forma, tam = nome.split('-'); c = Cena(luz=.5).grupo(m.bloco('#' + cor, forma == 'q', 12.4 if tam == 'g' else 10.2))
    elif nome.startswith('chao'): c = Cena(luz=.45).grupo(m.ladrilho(nome.split('-')[1])); op = dict(sombra=False, contorno=False)
    elif nome.startswith('nuvem'): c = Cena(luz=.62).grupo(m.nuvem(int(nome[-1]))); op = dict(sombra=False, contorno=False)
    elif nome == 'lua': c = Cena(luz=.5).grupo(m.lua()); op = dict(sombra=False, contorno=False)
    elif nome.startswith('chama'): _, t, q = nome.split('-'); c = Cena(luz=1.).grupo(m.chamas(int(q), {'p': .75, 'm': 1.1, 'g': 1.5}[t])); op = dict(sombra=False, contorno=False)
    img, x, y = aparar(c.render(l, a, pe, esc, **op))
    return nome, img, int(pe[0] - x), int(pe[1] - y)


# ---------- cenas ----------
def projetar(p, pe): x, y, z = p; return [round(float(pe[0] + (x - y) / 2 ** .5)), round(float(pe[1] + (x + y) / 2 ** .5 * .5 - z * 3 ** .5 / 2))]
def cena(nome):
    L, l, a, pe = m.L, 216, 190, (108, 112); fogo = (30, 34, 3)
    dia = nome == 'inicio'; c = Cena() if dia else Cena(sol=.62, luz=.42, tinta=(NOITE[0], .42))
    c.grupo(m.terreno(7, '#7ccf57' if dia else '#4f9a5c'))
    P = lambda f, x, y, e=1, g=0: c.grupo(f, (x, y, 0), e, g)
    P(m.barraca(luz=not dia), -30, 14, 1.3, 90); P(m.pinheiro(), -56, -14, 1.35); P(m.pinheiro('#4fae54'), -54, 52, 1.1); P(m.pinheiro('#4fae54'), -36, -48, 1.2)
    P(m.arvore('#6cc04a', '#ff4f4a') if dia else m.arvore(), 10, -52, 1.2); P(m.arbusto(flor='#ff8fb0'), 44, -56); P(m.flores('#fff6e6'), 58, -32); P(m.flores(), -14, 60)
    P(m.cogumelos(), 60, 6, .9); P(m.bandeira(), -4, -26, 1.25); P(m.pedras(), -58, 28, .8)
    P(m.lenha(), fogo[0], fogo[1], .95); P(m.tronco(), 30, 58, 1, 0); P(m.toco(), 56, 34, .9)
    P(m.lampiao(), -2, 40, .9); P(m.tigre(True), 22 if dia else 14, -4 if dia else 6, 1.35 if dia else 1.15, -29)
    if not dia:
        c.ponto((-30, 44, 8), .55, 40); c.ponto((0, 42, 9), .5, 26)
        if nome == 'fogueira-acesa': c.ponto((fogo[0], fogo[1], 14), 1.15, 92)
        else:
            for x, y in ((0, 0), (3, 2), (-3, 3), (1, -4)): c.por(bola((fogo[0] + x, fogo[1] + y, 4.4), 1.3), '#ff8a3c', brilho=.8)
            c.ponto((fogo[0], fogo[1], 6), .55, 26)
    img, x, y = aparar(c.render(l, a, pe, sombra=False)); f = projetar((fogo[0], fogo[1], 2.6), pe)
    return nome, img, [f[0] - int(x), f[1] - int(y)]


# ---------- terrenos ----------
CHAO = {  # base, face do degrau, enfeites (cor, quantos, tipo)
    'campo': ('#86d35f', '#b98555', 'mato'), 'floresta': ('#4fae54', '#9a6a45', 'mato'), 'deserto': ('#f4cd84', '#d99a5a', 'grao'), 'mar': ('#4bb4ea', '#3a93d4', 'agua'),
    'montanha': ('#a9bccb', '#7f8aa3', 'grao'), 'praia': ('#fae3a6', '#dfb671', 'grao'), 'noite': ('#4a4aa6', '#3a2f78', 'mato'), 'cidade': ('#a4dd8c', '#b98555', 'mato'), 'rio': ('#5cc8c0', '#3fa3a3', 'agua'), 'ouro': ('#fdc52c', '#c18010', ''),
}
W, H = 112, 56
def chao(nome):
    base, _, tipo = CHAO[nome]; r = rampa(base); fina = rampa(base, 19); rs = np.random.RandomState(len(nome) * 7 + ord(nome[0])); X, Y = np.meshgrid(np.arange(W), np.arange(H))
    cx, cy = X + .5 - W / 2, Y + .5 - H / 2; u, v = cx / 28 + cy / 14 + .5, cx / 28 - cy / 14 + .5; fu, fv = u - np.floor(u), v - np.floor(v); par = (np.floor(u) + np.floor(v)) % 2
    t = .655 + par * (.05 if tipo != 'agua' else .03); ond = sum(np.sin(2 * np.pi * (a * X / W + b * Y / H) + f) for a, b, f in ((1, 1, .4), (2, -1, 2), (1, -2, 4), (3, 1, 1))) / 4
    t = t + ond * (.075 if tipo == 'agua' else .055) + (fu - fv) * .012
    if tipo != 'agua': t = np.where((fu < .05) | (fv > .95), t - .05, np.where((fu > .95) | (fv < .05), t + .045, t))
    idx = np.clip(np.floor((t + .045) * 18 + (np.tile(BAYER, (14, 28)) - .5) * 1.1), 0, 18).astype(int); img = fina[idx].copy()
    def ponto(x, y, c): img[int(y) % H, int(x) % W] = r[c]
    if tipo == 'mato':
        for _ in range(26):
            x, y = rs.randint(W), rs.randint(H)
            for dx, dy, c in ((0, 0, 2), (0, -1, 3), (2, 0, 2), (2, -1, 3), (2, -2, 5), (-1, -1, 5), (1, 0, 2)): ponto(x + dx, y + dy, c)
    if tipo == 'grao':
        for _ in range(30):
            x, y = rs.randint(W), rs.randint(H); [ponto(x + dx, y + dy, c) for dx, dy, c in ((0, 0, 3), (1, 0, 2), (0, -1, 6), (1, -1, 5))]
    if tipo == 'agua':
        for _ in range(13):
            x, y, n = rs.randint(W), rs.randint(H), rs.randint(3, 8)
            for k in range(n): ponto(x + k, y, 6); ponto(x + k + 1, y + 1, 5 if k % 2 else 3)
            ponto(x - 1, y + 1, 6)
    return np.dstack([img, np.full((H, W), 255)]).astype(np.uint8)
def bordas(nome, tex):
    """degrau de frente (embaixo do terreno) e dentes do fundo (em cima)"""
    _, face, tipo = CHAO[nome]; r, g = rampa(face), rampa(CHAO[nome][0]); alt = 13; b = np.zeros((7 + alt + 4, W, 4), np.uint8); topo = np.zeros((7, W, 4), np.uint8)
    for x in range(W):
        dx = (x + .5 - W / 2 + 14) % 28 - 14; d = int(round(7 * (1 - abs(dx) / 14) + .001)); esq = dx < 0
        for y in range(d): b[y, x] = tex[(H // 2 + y) % H, x]
        for y in range(alt):
            t = (.74 if esq else .5) - y * .012 + (.1 if (x * 7 + y * 13) % 11 == 0 else 0); c = r[int(np.clip(t * 6 + (BAYER[y % 4, x % 4] - .5) * .9, 0, 6))]
            if y < 3 + ((x * 5) % 7 > 3) and tipo in ('mato',): c = g[5 if esq else 3] if y else g[6]
            if tipo == 'agua' and ((x // 2) % 5 == 1 or y > alt - 3 and (x + y) % 3): c = g[6] if y > alt - 3 else g[5]
            if tipo == 'grao' and y < 2: c = g[6 if y == 0 else 4]
            b[d + y, x] = (*c, 255)
        for y in range(4): b[d + alt + y, x] = (40, 24, 60, 80 if (x + y) % 2 or y < 2 else 0)
        e = int(round(7 * (1 - abs(dx) / 14)))
        for y in range(7 - e, 7): topo[y, x] = tex[(H // 2 - 7 + y) % H, x] if y > 7 - e else (*g[6], 255)
    return b, topo
def ceu(cores, alt, larg=64, estrelas=0):
    c = np.array([rgb(x) for x in cores], float); img = np.zeros((alt, larg, 3)); rs = np.random.RandomState(5)
    for y in range(alt):
        t = y / alt * (len(c) - 1) * 6; b = np.floor(t + BAYER[y % 4, np.arange(larg) % 4]) / 6; k = np.minimum(b.astype(int), len(c) - 2); f = (b - k)[:, None]; img[y] = c[k] * (1 - f) + c[k + 1] * f
    for _ in range(estrelas):
        x, y = rs.randint(larg), int(rs.rand() ** 1.3 * alt * .5); img[y, x] = 255
        if rs.rand() < .18: [img.__setitem__((min(alt - 1, max(0, y + a)), (x + b) % larg), (200, 190, 255)) for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0))]
    return img.astype(np.uint8)


def uri(a):
    f = io.BytesIO(); im = Image.fromarray(a)
    if a.shape[2] == 4 and (a[..., 3] == 255).all(): im = im.convert('RGB')
    if im.mode == 'RGB': im = im.quantize(256, dither=0)
    im.save(f, 'PNG', optimize=True); return 'url(data:image/png;base64,' + base64.b64encode(f.getvalue()).decode() + ')'


def main():
    nomes = [*SPRITES, *NOTURNOS, 'nuvem0', 'nuvem1', 'lua', *(f'tigre-{h}-{t}' for h in ('serio', 'feliz') for t in 'pmg'), *(f'chao-{t}' for t in ('terra', 'areia', 'tabua', 'pedra')), *(f'chama-{t}-{q}' for t in 'pmg' for q in range(3))]
    for cor in CLASSES: nomes += [f'bloco-{cor[1:]}-{f}-{t}' for f in 'rq' for t in 'pg']
    nomes += [f'bloco-{c}-{f}-p' for c in ('fbba00', 'cfc6bb') for f in 'rq']
    with ProcessPoolExecutor() as ex: res = list(ex.map(um, nomes)); cenas = list(ex.map(cena, ['inicio', 'fogueira-acesa', 'fogueira-brasa']))
    # folha única, em prateleiras
    LARG = 512; x = y = h = 0; pos = {}
    for n, im, ax, ay in sorted(res, key=lambda r: -r[1].shape[0]):
        a, l = im.shape[:2]
        if x + l > LARG: x, y, h = 0, y + h + 1, 0
        pos[n] = (x, y, l, a, ax, ay, im); x += l + 1; h = max(h, a)
    folha = np.zeros((y + h, LARG, 4), np.uint8)
    for px, py, l, a, _, _, im in pos.values(): folha[py:py + a, px:px + l] = im
    (RAIZ / 'img').mkdir(exist_ok=True); Image.fromarray(folha).save(RAIZ / 'img/arte.png', optimize=True)
    info = {}
    for n, im, fogo in cenas: Image.fromarray(im).save(RAIZ / f'img/{n}.png', optimize=True); info[n] = [im.shape[1], im.shape[0], *fogo]
    js = '// Gerado por tools/arte.py: não editar.\n// nome: [x, y, largura, altura, pé x, pé y] em pixels da folha img/arte.png\n'
    js += f'export const FOLHA = [{LARG}, {folha.shape[0]}];\nexport const SPRITES = ' + json.dumps({k: list(v[:6]) for k, v in sorted(pos.items())}, separators=(',', ':')) + ';\nexport const CENAS = ' + json.dumps(info, separators=(',', ':')) + ';\n'
    (RAIZ / 'js/sprites.js').write_text(js)
    css = '/* Gerado por tools/arte.py: não editar. */\n'
    for n in CHAO:
        t = chao(n); b, tp = bordas(n, t); css += f'.chao-{n}{{background-image:{uri(t)}}}\n'
        if n != 'ouro': css += f'.borda-{n}{{background-image:{uri(b)}}}\n.topo-{n}{{background-image:{uri(tp)}}}\n'
    css += f".ceu-dia{{background-image:{uri(ceu(['#7cc8f5', '#a9e1ff', '#d6f2ff', '#fff0d2', '#ffe0b8'], 420, 8))}}}\n.ceu-noite{{background-image:{uri(ceu(['#120d3d', '#241a63', '#463089', '#7a469c', '#b85f94'], 300, 128, 60))}}}\n"
    (RAIZ / 'css/arte.css').write_text(css)
    # símbolo do app
    c = Cena().grupo(m.tigre(True), giro=-29).render(64, 64, (31, 84), 1.95, sombra=False); f = np.dstack([ceu(['#7cc8f5', '#d6f2ff'], 64, 64), np.full((64, 64), 255)]).astype(np.uint8)
    f[46:] = chao('campo')[:18, :64]; a = c[..., 3] > 0; f[a] = c[a]; im = Image.fromarray(f).convert('RGB')
    for n in (192, 512): im.resize((n, n), 0).save(RAIZ / f'icons/icone-{n}.png', optimize=True)
    print('folha', folha.shape, 'cenas', info)


if __name__ == '__main__': main()
