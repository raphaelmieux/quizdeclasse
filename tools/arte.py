#!/usr/bin/env python3
"""Desenha toda a arte isométrica do jogo: python3 tools/arte.py (precisa de numpy e Pillow)."""
import base64, io, json, re, sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
import modelos as m
import pecas
from iso import BAYER, Cena, bola, capsula, rampa, rgb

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
    'capim': m.capim, 'capim-escuro': lambda: m.capim('#43a552'),
}
NOTURNOS = {'n-barraca': lambda: m.barraca(luz=True), 'n-pinheiro': m.pinheiro, 'n-fogueira': lambda: m.lenha().grupo(m.chamas(1, .8)), 'n-lampiao': m.lampiao, 'n-arvore': m.arvore, 'n-toco': m.toco, 'capim-noite': lambda: m.capim('#7f8fe0')}
# o que o vento balança: (pixels no topo, altura)
VENTO = {**{n: (1.5, 32) for n in ('pinheiro', 'pinheiro-claro', 'pinheiro-neve', 'n-pinheiro')}, **{n: (1.7, 30) for n in ('arvore', 'macieira', 'arvore-outono', 'cerejeira', 'n-arvore')},
         **{n: (1.1, 9) for n in ('arbusto', 'arbusto-branco')}, **{n: (1.5, 8) for n in ('flores', 'flores-brancas', 'flores-azuis')}, 'palmeira': (2.4, 28), 'juncos': (2, 20), 'guardasol': (.7, 24), 'barco': (1.2, 32), 'boia': (1.4, 20),
         **{n: (2.6, 11) for n in ('capim', 'capim-escuro', 'capim-noite')}}
LUZES = {'n-barraca': ((26, 0, 8), .7, 34), 'n-fogueira': ((0, 0, 12), 1.1, 34), 'n-lampiao': ((3, 3, 8), .9, 22)}


def fases(nome): return 8 if nome.startswith(('brisa', 'tigre')) else 6 if nome.startswith('chama') else 4 if nome in VENTO or nome in ('bandeira', 'n-fogueira', 'ave') or nome.startswith('borboleta') else 1
def tira(quadros):
    """põe os quadros lado a lado, todos com o mesmo recorte"""
    a = np.stack([q[..., 3] for q in quadros]).max(0); ys, xs = np.where(a > 0); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return np.hstack([q[y0:y1, x0:x1] for q in quadros]), x0, y0
def um(nome):
    """devolve (nome, imagem com os quadros em fila, x do pé, y do pé)"""
    n = fases(nome); qs = [desenhar(nome, q / n) for q in range(n)]; pe = qs[0][1]; img, x, y = tira([q[0] for q in qs])
    return nome, img, int(pe[0] - x), int(pe[1] - y)
def brisa(q):
    """risquinho de vento que corre e termina num caracol"""
    img = np.zeros((26, 90, 4), np.uint8); t = np.linspace(0, 1, 400); reto = t < .62; x = np.where(reto, t / .62 * 58 + 4, 0); y = np.where(reto, 19 + 1.6 * np.sin(t * 14), 0)
    g = (t - .62) / .38; a = np.pi / 2 - g * 2 * np.pi * 1.15; r = 8.5 * (1 - g * .62); x = np.where(reto, x, 62 + r * np.cos(a)); y = np.where(reto, y, 10.6 + r * np.sin(a))
    cab = q * 1.45; f = (t < cab) & (t > cab - .5)
    for i in np.where(f)[0]: img[int(round(y[i])), int(round(x[i]))] = (255, 255, 255, 210 if cab - t[i] < .36 else 110)
    img[0, 0, 3] = img[-1, -1, 3] = 1; return img
BORBOLETA = [['##...##', '###.###', '.##k##.', '.##k##.', '##.k.##'], ['.##.##.', '.##.##.', '.##k##.', '..#k#..', '.##k##.'], ['..#.#..', '..#.#..', '..#k#..', '..#k#..', '..#k#..'], ['.##.##.', '.##.##.', '.##k##.', '..#k#..', '.##k##.']]
def borboleta(q, cor):
    img = np.zeros((5, 7, 4), np.uint8)
    for y, l in enumerate(BORBOLETA[int(q * 4)]):
        for x, c in enumerate(l):
            if c != '.': img[y, x] = (*((61, 31, 26) if c == 'k' else [min(255, v + (30 if y < 2 else 0)) for v in rgb(cor)]), 255)
    return img
def desenhar(nome, q):
    if nome == 'brisa': return brisa(q), (0, 19)
    if nome.startswith('borboleta'): return borboleta(q, {'a': '#ffd23f', 'b': '#ff8fb0', 'c': '#8fc4ff'}[nome[-1]]), (3, 5)
    esc, l, a, pe, op = 1, 130, 110, (50, 84), {}
    if nome == 'bandeira': c = Cena().grupo(m.bandeira(q=q))
    elif nome == 'ave': c = Cena(luz=.55).grupo(m.ave(q), giro=-45); pe = (50, 84)
    elif nome in SPRITES: c = Cena().grupo(SPRITES[nome]())
    elif nome in NOTURNOS:
        c = Cena(sol=.8, tinta=NOITE).grupo(NOTURNOS[nome]() if nome != 'n-fogueira' else m.lenha().grupo(m.chamas(q, .8)))
        if nome in LUZES: c.ponto(*LUZES[nome])
    elif nome.startswith('tigre'):
        _, humor, tam = nome.split('-'); esc = {'p': 1, 'm': 1.7, 'g': 2.4}[tam]
        w = np.sin(2 * np.pi * q); c = Cena().grupo(m.tigre(humor == 'feliz', aceno=w if humor == 'feliz' else 0, rabo=w * 1.3, pisca=round(q * 8) == 5, sobe=-1 / esc if w < -.3 else 0), giro=-29); l, a, pe = int(110 * esc), int(60 * esc), (int(30 * esc), int(48 * esc))
        op['sombra'] = tam == 'p'
    elif nome.startswith('bloco'):
        _, cor, forma, tam = nome.split('-'); c = Cena(luz=.5).grupo(m.bloco('#' + cor, forma == 'q', 12.4 if tam == 'g' else 10.2))
    elif nome.startswith('chao'): c = Cena(luz=.45).grupo(m.ladrilho(nome.split('-')[1])); op = dict(sombra=False, contorno=False)
    elif nome.startswith('nuvem'): c = Cena(luz=.62).grupo(m.nuvem(int(nome[-1]))); op = dict(sombra=False, contorno=False)
    elif nome == 'lua': c = Cena(luz=.5).grupo(m.lua()); op = dict(sombra=False, contorno=False)
    elif nome.startswith('chama'): t = nome[-1]; c = Cena(luz=1.).grupo(m.chamas(q, {'p': .75, 'm': 1.1, 'g': 1.5}[t])); op = dict(sombra=False, contorno=False)
    if nome.startswith('capim'): op['contorno'] = False
    if nome in VENTO: c = c.dobrado(q, *VENTO[nome])
    return c.render(l, a, pe, esc, **op), pe


# ---------- cenas ----------
def projetar(p, pe): x, y, z = p; return [round(float(pe[0] + (x - y) / 2 ** .5)), round(float(pe[1] + (x + y) / 2 ** .5 * .5 - z * 3 ** .5 / 2))]
def cena(nome):
    with ThreadPoolExecutor(4) as ex: qs = list(ex.map(lambda q: quadro(nome, q / 4), range(4)))
    img, x, y = tira([q[0] for q in qs]); f = qs[0][1]; return nome, img, [f[0] - int(x), f[1] - int(y)]
def entrada(q):
    """o acampamento do mapa na entrada do celular"""
    pe = (78, 92); fogo = (20, 24, 3); c = Cena().grupo(m.terreno(5, '#7ccf57'))
    P = lambda f, x, y, e=1, g=0: c.grupo(f, (x, y, 0), e, g)
    V = lambda f, x, y, e, k, h: P(f.dobrado(q - (x - y) / 300, k, h), x, y, e)
    P(m.barraca(), -22, 8, 1.15, 90); V(m.pinheiro(), -38, -18, 1.2, 1.2, 32); V(m.pinheiro('#4fae54'), -36, 36, 1, 1.3, 32); V(m.arvore('#6cc04a', '#ff4f4a'), 4, -38, 1.1, 1.4, 30)
    V(m.arbusto(flor='#ff8fb0'), 32, -38, .9, 1, 9); V(m.flores(), -6, 42, .9, 1.4, 8); P(m.bandeira(q=q), -8, -20, 1.1); P(m.lenha(), 20, 24, .9)
    P(m.toco(), 40, 14, .8); P(m.cogumelos(), 41, -10, .8); P(m.tigre(True, np.sin(2 * np.pi * q)), 15, -6, 1.3, -29)
    return c.render(156, 150, pe, sombra=False), projetar(fogo, pe)
# ilhas da entrada: as pequenas ficam no mapa do celular, as grandes no mar das telas largas. figura, x, y, tamanho, giro
ILHAS = {
    'floresta-p': (('#4fae54',), [(m.pinheiro, -20, -12, 1.15), (lambda: m.pinheiro('#4fae54'), 2, -22), (m.arvore, -18, 18, .95), (lambda: m.pinheiro('#4fae54'), 22, -16, .8), (m.cogumelos, 18, 14, .9), (m.toco, 2, 20, .8)]),
    'montanha-p': (('#a9bccb', '#7f8aa3'), [(m.pico, -6, -8, 1.2), (SPRITES['pinheiro-neve'], -18, 22, .9), (SPRITES['pinheiro-neve'], 22, -20, .8), (SPRITES['pedras-neve'], 20, 14, .9)]),
    'rio-p': (('#5cc8c0', '#3fa3a3'), [(m.caiaque, 2, 4), (m.juncos, -22, -18, 1.1), (m.ninfeias, 22, -16, .9), (m.juncos, -24, 20, .8)]),
    'deserto-p': (('#efcb84', '#c98f52'), [(m.cacto, -16, -12, 1.1), (m.cacto, 18, -18, .8), (lambda: m.pedras('#c98f52'), 14, 14, .9)]),
    'floresta-g': (('#4fae54',), [(m.pinheiro, -38, -30, 1.3), (SPRITES['pinheiro-claro'], -12, -38, 1.15), (SPRITES['pinheiro-claro'], -40, 2, 1.15), (m.pinheiro, -16, -10, 1.35), (m.pinheiro, 14, -36), (m.pinheiro, -38, 32), (SPRITES['pinheiro-claro'], -10, 20, 1.1), (SPRITES['pinheiro-claro'], 38, -34, .9), (m.cogumelos, 24, 6), (m.toco, 12, 34), (m.tronco, 32, 28, .9), (SPRITES['arbusto'], 36, -8, .9)]),
    'montanha-g': (('#a9bccb', '#7f8aa3'), [(m.pico, -16, -18, 1.7), (m.pico, 24, -28, 1.05), (SPRITES['pinheiro-neve'], -38, 20, 1.1), (SPRITES['pinheiro-neve'], -24, 36, .95), (SPRITES['pinheiro-neve'], 34, 4, .9), (SPRITES['pinheiro-neve'], 0, 34, .8), (SPRITES['pedras-neve'], 24, 26, 1.1)]),
    'rio-g': (('#5cc8c0', '#3fa3a3'), [(m.caiaque, 6, 8, 1.25), (m.juncos, -36, -30, 1.3), (m.juncos, -38, 30), (m.juncos, 34, -36), (m.ninfeias, 30, 30, 1.1), (m.ninfeias, -14, -18, .9)]),
    'deserto-g': (('#efcb84', '#c98f52'), [(m.cacto, -28, -24, 1.4), (m.cacto, 24, -32), (m.cacto, -34, 26, .8), (lambda: m.pedras('#c98f52'), 24, 22, 1.3), (lambda: m.pedras('#c98f52'), -2, 4, .8), (lambda: m.barraca('#f7e3b4'), 6, -8, 1, 90)]),
    'campo-g': (('#8fd66a',), [(lambda: m.arvore('#6cc04a', '#ff4f4a'), -28, -28, 1.3), (m.arvore, 18, -36, 1.1), (lambda: m.arvore('#6cc04a', '#ff4f4a'), -36, 20, 1.05), (lambda: m.barraca('#4b8fd0'), 10, 4, 1.1, 90), (m.flores, 34, 24, 1.1), (lambda: m.flores('#fff6e6'), -4, 36, 1.1), (SPRITES['arbusto'], 36, -6)]),
}
def ilha(nome):
    chao_, coisas = ILHAS[nome]; g = nome[-1] == 'g'; c = Cena().grupo(m.terreno(5 if g else 3.4, *chao_))
    for f, x, y, *r in coisas: c.grupo(f(), (x, y, 0), *r)
    return nome, c.render(*((160, 150, (80, 92)) if g else (112, 112, (56, 72))), sombra=False)
def quadro(nome, q):
    if nome == 'capa': return entrada(q)
    L, l, a, pe = m.L, 216, 190, (108, 112); fogo = (30, 34, 3)
    dia = nome == 'inicio'; c = Cena() if dia else Cena(sol=.62, luz=.42, tinta=(NOITE[0], .42))
    c.grupo(m.terreno(7, '#7ccf57' if dia else '#4f9a5c'))
    P = lambda f, x, y, e=1, g=0: c.grupo(f, (x, y, 0), e, g)
    V = lambda f, x, y, e, k, h: P(f.dobrado(q - (x - y) / 300, k, h), x, y, e)  # o vento chega primeiro à esquerda
    pisca = 1 + .1 * np.sin(2 * np.pi * q) + .05 * np.sin(4 * np.pi * q + 1)
    P(m.barraca(luz=not dia), -30, 14, 1.3, 90); V(m.pinheiro(), -56, -14, 1.35, 1.2, 32); V(m.pinheiro('#4fae54'), -54, 52, 1.1, 1.3, 32); V(m.pinheiro('#4fae54'), -36, -48, 1.2, 1.3, 32)
    V(m.arvore('#6cc04a', '#ff4f4a') if dia else m.arvore(), 10, -52, 1.2, 1.4, 30); V(m.arbusto(flor='#ff8fb0'), 44, -56, 1, 1, 9); V(m.flores('#fff6e6'), 58, -32, 1, 1.4, 8); V(m.flores(), -14, 60, 1, 1.4, 8)
    P(m.cogumelos(), 60, 6, .9); P(m.bandeira(q=q), -4, -26, 1.25); P(m.pedras(), -58, 28, .8)
    P(m.lenha(), fogo[0], fogo[1], .95); P(m.tronco(), 30, 58, 1, 0); P(m.toco(), 56, 34, .9)
    P(m.lampiao(), -2, 40, .9); P(m.tigre(True, np.sin(2 * np.pi * q)), 22 if dia else 14, -4 if dia else 6, 1.35 if dia else 1.15, -29)
    if not dia:
        c.ponto((-30, 44, 8), .55, 40); c.ponto((0, 42, 9), .5, 26)
        if nome == 'fogueira-acesa': c.ponto((fogo[0], fogo[1], 14), 1.15 * pisca, 92 * (.6 + .4 * pisca))
        else:
            for x, y in ((0, 0), (3, 2), (-3, 3), (1, -4)): c.por(bola((fogo[0] + x, fogo[1] + y, 4.4), 1.3), '#ff8a3c', brilho=.8)
            c.ponto((fogo[0], fogo[1], 6), .55 * pisca, 26)
    return c.render(l, a, pe, sombra=False), projetar((fogo[0], fogo[1], 2.6), pe)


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
    return np.dstack([img, np.full((H, W), 255)]).astype(np.uint8)
def papel():
    """mapa de papel antigo, com dobras, curvas de nível e uma trilha tracejada: fundo das telas de leitura"""
    N = 192; cor = [rgb(c) for c in ('#d2b078', '#dabb82', '#e3c68d', '#ead09b', '#f0d9a8', '#f5e2b6', '#f9eac6')]; rs = np.random.RandomState(4); X, Y = np.meshgrid(np.arange(N), np.arange(N)); T = 2 * np.pi / N
    onda = lambda fs: sum(np.sin(T * (a * X + b * Y) + f) for a, b, f in fs) / len(fs)
    mancha = onda(((1, 1, .3), (2, -1, 2.1), (-1, 2, 4), (3, 2, 1)))
    k = np.clip(np.floor(4.1 + mancha * 1.1 + (np.tile(BAYER, (N // 4, N // 4)) - .5) * .9), 3, 5).astype(int)
    rel = (onda(((1, 0, 1), (0, 1, 2.4), (1, -1, .5), (2, 1, 3.6))) + 1) * 4.2; niv = np.floor(rel)  # curvas de nível
    k[(niv != np.roll(niv, 1, 0)) | (niv != np.roll(niv, 1, 1))] = 2
    def ponto(x, y, c): k[int(y) % N, int(x) % N] = c
    for x in range(N):  # trilha tracejada, que emenda de um lado ao outro
        if x % 9 < 5: y = 96 + 26 * np.sin(T * x) + 9 * np.sin(T * 3 * x + 1); ponto(x, y, 0); ponto(x, y + 1, 1)
    def desenho(x, y, linhas):
        for j, l in enumerate(linhas):
            for i, v in enumerate(l):
                if v != '.': ponto(x + i, y + j, int(v))
    arv = ['...1...', '..111..', '..121..', '.11211.', '.12221.', '1122211', '...0...', '...0...']; mon = ['.....1......', '....121.....', '...12.21..1.', '..12...2112.', '.12....12..2', '12....12....']; xis = ['0...0', '.0.0.', '..0..', '.0.0.', '0...0']
    rosa = ['.....0.....', '.....0.....', '....010....', '....010....', '..1.010.1..', '00001010000'[:11], '..1.010.1..', '....010....', '....010....', '.....0.....', '.....0.....']
    for x, y in ((18, 30), (27, 34), (20, 42), (140, 150), (150, 146), (112, 34)): desenho(x, y, arv)
    for x, y in ((66, 22), (76, 27), (40, 156)): desenho(x, y, mon)
    desenho(100, 116, xis); desenho(158, 48, rosa)
    for _ in range(60): ponto(rs.randint(N), rs.randint(N), 3)
    for p in (0, N // 2):  # dobras do papel
        for q in range(N):
            for d, v in ((0, 2), (1, 6)): ponto(p + d, q, v if (q + d) % 7 else 4); ponto(q, p + d, v if (q + d) % 5 else 4)
    return np.dstack([np.array(cor, np.uint8)[k], np.full((N, N), 255, np.uint8)])
def rasgo(papel_, borda, semente=3, S=6, M=48):
    """moldura de papel rasgado para border-image: só o que passa do retângulo, com dentes irregulares e uma sombra leve"""
    N = M + 2 * S; rs = np.random.RandomState(semente); cheio = np.zeros((N, N), bool); cheio[S:N - S, S:N - S] = True
    for lado in range(4):  # cada lado sobe e desce um ponto por vez e começa e termina igual, para emendar
        d = [2]
        while len(d) < M:
            falta = M - len(d); passo = rs.choice([-1, 0, 0, 1]); n = min(4, max(1, d[-1] + passo))
            if abs(n - 2) >= falta: n = d[-1] - int(np.sign(d[-1] - 2))
            d += [n] * min(falta, int(rs.choice([1, 2, 2, 3])))
        for i, n in enumerate(d[:M]):
            for k in range(1, n + 1):
                a, b = S - k, S + i; y, x = ((a, b), (b, N - 1 - a), (N - 1 - a, b), (b, a))[lado]; cheio[y, x] = True
    for y, x in ((S - 1, S - 1), (S - 1, N - S), (N - S, S - 1), (N - S, N - S)): cheio[y, x] = True
    img = np.zeros((N, N, 4), np.uint8); viz = lambda dy, dx: np.pad(cheio, 1)[1 + dy:1 + dy + N, 1 + dx:1 + dx + N]
    img[~cheio & viz(-1, 0)] = (40, 20, 8, 80); img[cheio] = papel_
    img[cheio & ~(viz(1, 0) & viz(-1, 0) & viz(0, 1) & viz(0, -1))] = borda
    img[S:N - S, S:N - S] = 0
    return img
def ondas(nome):
    """brilhos da água, numa camada solta que corre por cima"""
    r = rampa(CHAO[nome][0]); rs = np.random.RandomState(11); img = np.zeros((H * 2, W, 4), np.uint8)
    def ponto(x, y, c): img[y % (H * 2), x % W] = (*r[c], 255)
    for i in range(24):
        x, y, n = rs.randint(W), (i * 14 // 3 + rs.randint(4)), rs.randint(3, 9)
        if nome == 'rio':  # riscos na direção da correnteza
            for k in range(n + 3): ponto(x + k, y + k // 2, 6 if k > 2 else 5)
        else:
            for k in range(n): ponto(x + k, y, 6); ponto(x + k + 1, y + 1, 5 if k % 2 else 3)
            ponto(x - 1, y + 1, 6)
    return img
def bordas(nome, tex, q=0):
    """degrau de frente (embaixo do terreno) e dentes do fundo (em cima)"""
    _, face, tipo = CHAO[nome]; r, g = rampa(face), rampa(CHAO[nome][0]); alt = 13; b = np.zeros((7 + alt + 4, W, 4), np.uint8); topo = np.zeros((7, W, 4), np.uint8)
    for x in range(W):
        dx = (x + .5 - W / 2 + 14) % 28 - 14; d = int(round(7 * (1 - abs(dx) / 14) + .001)); esq = dx < 0
        for y in range(d): b[y, x] = tex[(H // 2 + y) % H, x]
        for y in range(alt):
            t = (.74 if esq else .5) - y * .012 + (.1 if (x * 7 + y * 13) % 11 == 0 else 0); c = r[int(np.clip(t * 6 + (BAYER[y % 4, x % 4] - .5) * .9, 0, 6))]
            if y < 3 + ((x * 5) % 7 > 3) and tipo in ('mato',): c = g[5 if esq else 3] if y else g[6]
            if tipo == 'agua' and ((x // 2) % 5 == 1 and (y - q * 3 + x * 5) % 12 < 8 or (x // 2) % 5 == 3 and (y - q * 3 + x * 3) % 12 < 3 or y > alt - 3 and (x + y + q) % 3): c = g[6] if y > alt - 3 else g[5]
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


def icones():
    """ícones do app: o rosto do tigre (icons/favicon.png, 64 x 64) sobre o céu do jogo"""
    rosto = Image.open(RAIZ / 'icons/favicon.png').convert('RGBA')
    # o recorte redondo do Android precisa de mais folga em volta
    for nome, vezes in (('icone', 7), ('icone-redondo', 6)):
        f = Image.fromarray(ceu(['#7cc8f5', '#d6f2ff'], 64, 64).astype(np.uint8)).convert('RGB').resize((512, 512), 0)
        g = rosto.resize((64 * vezes,) * 2, 0); f.paste(g, ((512 - g.width) // 2,) * 2, g)
        f.save(RAIZ / f'icons/{nome}-512.png', optimize=True); f.resize((192, 192), Image.LANCZOS).save(RAIZ / f'icons/{nome}-192.png', optimize=True)


def main():
    nomes = [*SPRITES, *NOTURNOS, 'nuvem0', 'nuvem1', 'lua', *(f'tigre-{h}-{t}' for h, ts in (('serio', 'pm'), ('feliz', 'pmg')) for t in ts), *(f'chao-{t}' for t in ('terra', 'areia', 'tabua', 'pedra')), *(f'chama-{t}' for t in 'pmg'), 'ave', 'brisa', 'borboleta-a', 'borboleta-b', 'borboleta-c']
    for cor in CLASSES: nomes += [f'bloco-{cor[1:]}-{f}-{t}' for f in 'rq' for t in 'pg']
    nomes += [f'bloco-{c}-{f}-p' for c in ('fbba00', 'cfc6bb') for f in 'rq']
    with ProcessPoolExecutor() as ex: res = list(ex.map(um, nomes)); cenas = list(ex.map(cena, ['inicio', 'capa', 'fogueira-acesa', 'fogueira-brasa'])); ilhas = list(ex.map(ilha, ILHAS))
    # folha única, em prateleiras
    LARG = 1024; x = y = h = 0; pos = {}
    for n, im, ax, ay in sorted(res, key=lambda r: -r[1].shape[0]):
        a, l = im.shape[:2]
        if x + l > LARG: x, y, h = 0, y + h + 1, 0
        pos[n] = (x, y, l, a, ax, ay, im); x += l + 1; h = max(h, a)
    folha = np.zeros((y + h, LARG, 4), np.uint8)
    for px, py, l, a, _, _, im in pos.values(): folha[py:py + a, px:px + l] = im
    (RAIZ / 'img').mkdir(exist_ok=True); Image.fromarray(folha).save(RAIZ / 'img/arte.png', optimize=True)
    info = {}
    for n, im, fogo in cenas: Image.fromarray(im).save(RAIZ / f'img/{n}.png', optimize=True); info[n] = [im.shape[1] // 4, im.shape[0], *fogo]
    # as ilhas da entrada, lado a lado
    xs = np.cumsum([0] + [im.shape[1] for _, im in ilhas]); mar = np.zeros((max(im.shape[0] for _, im in ilhas), xs[-1], 4), np.uint8)
    for (_, im), x in zip(ilhas, xs): mar[:im.shape[0], x:x + im.shape[1]] = im
    Image.fromarray(mar).save(RAIZ / 'img/ilhas.png', optimize=True)
    js = '// Gerado por tools/arte.py: não editar.\n// nome: [x, y, largura, altura, pé x, pé y, quadros] em pixels da folha img/arte.png\n'
    js += f'export const FOLHA = [{LARG}, {folha.shape[0]}];\nexport const SPRITES = ' + json.dumps({k: [v[0], v[1], v[2] // fases(k), *v[3:6], *([fases(k)] if fases(k) > 1 else [])] for k, v in sorted(pos.items())}, separators=(',', ':')) + ';\nexport const CENAS = ' + json.dumps(info, separators=(',', ':')) + ';\nexport const ILHAS = ' + json.dumps({n: [int(x), im.shape[1], im.shape[0]] for (n, im), x in zip(ilhas, xs)}, separators=(',', ':')) + ';\n'
    (RAIZ / 'js/sprites.js').write_text(js)
    css = '/* Gerado por tools/arte.py: não editar. */\n'
    for n in CHAO:
        t = chao(n); b, tp = bordas(n, t); agua = CHAO[n][2] == 'agua'
        if agua: b = np.vstack([bordas(n, t, q)[0] for q in range(4)]); css += f'.onda-{n}{{background-image:{uri(ondas(n))}}}\n'
        css += f'.chao-{n}{{background-image:{uri(t)}}}\n'
        if n != 'ouro': css += f'.borda-{n}{{background-image:{uri(b)}}}\n.topo-{n}{{background-image:{uri(tp)}}}\n'
    mapa = papel()
    # beirada dos papéis translúcidos: o traço é mais escuro porque clareia junto com o papel
    fibras = ''.join(f'--fibra-{n}:{uri(rasgo((*rgb(c), 255), (*rgb(t), 255)))};' for n, c, t in (('mapa', '#f0d9a8', '#4a240a'), ('claro', '#fffaeb', '#2c1000'), ('ouro', '#ffd45c', '#70400f'), ('sol', '#ffe28f', '#4a240a')))
    css += f":root{{--mapa:{uri(mapa)};{fibras}--rasgo-cheio:{uri(rasgo((240, 217, 168, 255), (122, 82, 38, 255)))};--rasgo-bom:{uri(rasgo((214, 243, 208, 255), (28, 138, 60, 255)))};--rasgo-ruim:{uri(rasgo((255, 229, 220, 255), (194, 47, 19, 255)))}}}\n"
    css += ':root{' + ';'.join(f'--{n}:{uri(im)}' for n, im in pecas.pecas().items()) + '}\n'
    css += f".ceu-dia{{background-image:{uri(ceu(['#7cc8f5', '#a9e1ff', '#d6f2ff', '#fff0d2', '#ffe0b8'], 420, 8))}}}\n.ceu-noite{{background-image:{uri(ceu(['#120d3d', '#241a63', '#463089', '#7a469c', '#b85f94'], 300, 128, 60))}}}\n"
    (RAIZ / 'css/arte.css').write_text(css)
    icones()
    print('folha', folha.shape, 'cenas', info)


if __name__ == '__main__': main()
