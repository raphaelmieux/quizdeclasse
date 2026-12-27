"""Os objetos do jogo: tigre, plantas, casas e barcos. Unidade = 1 pixel de arte."""
import numpy as np
from iso import Cena, rampa, bola, caixa, capsula, cone, rosca, telhado, junta, menos

OURO, CREME, TINTA, LENCO = '#f7a823', '#fff3dc', '#3d1f1a', '#ffe14d'


def tigre(feliz=False, aceno=0, rabo=0, pisca=False, sobe=0):
    """De frente para o eixo +y; quem chama gira. Cabeça e corpo quase da mesma largura."""
    c = Cena()
    def listras(p):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        topo = (z > 31.5) & (y > -6) & ((x < 1.1) | ((np.abs(x - 3.7) < .8) & (z > 32.6)))
        lado = (x > 7.1 - (z - 24) * .05) & (y < 6) & (np.abs(((z - 21.6) % 3.6) - 1.8) < .75) & (z < 30) & (z > 21)
        tras = (y < -4) & (np.abs(((z - 20) % 4) - 2) < .9)
        return topo | lado | tras
    cabeca = junta(2.5, bola((0, 0, 26.5), (9.6, 8.6, 8.6)), bola((-4.6, 2, 23.6), (5, 5, 4.6)), bola((4.6, 2, 23.6), (5, 5, 4.6)))
    corpo_todo, c = c, Cena()
    c.por(cabeca, [OURO, TINTA], listras)
    for l in (-1, 1):
        c.por(bola((l * 6.9, -.6, 34.2), (3.1, 2.3, 3.3)), OURO)
        c.por(bola((l * 6.9, 1.2, 34), (1.7, 1.3, 2)), '#ffc9b8')
        c.por(bola((l * 6.7, 7.1, 22.7), (1.7, .9, 1.1)), '#ff9a86', brilho=.15)
        if feliz:
            c.por(junta(.3, capsula((l * 2.6, 8.6, 26.3), (l * 4.2, 8.5, 27.9), .62), capsula((l * 4.2, 8.5, 27.9), (l * 5.8, 7.6, 26.3), .62)), TINTA)
        elif pisca:
            c.por(capsula((l * 2.9, 8.6, 26.2), (l * 5.4, 7.9, 26.2), .62), TINTA)
        else:
            c.por(bola((l * 4.1, 7.9, 26.6), (1.55, 1.1, 2.2)), '#2a1418')
            c.por(bola((l * 4.1 - .5, 9, 27.6), (.62, .5, .7)), '#ffffff', brilho=.6)
    c.por(junta(1, bola((-1.8, 7.7, 22.4), (2.7, 2.2, 2.2)), bola((1.8, 7.7, 22.4), (2.7, 2.2, 2.2)), bola((0, 7.4, 21), (2.2, 1.8, 1.6))), CREME)
    c.por(bola((0, 10, 23.9), (1.35, .9, .95)), '#5a2430')
    if feliz: c.por(bola((0, 9.4, 20.7), (1.5, 1, 1.3)), '#a8323c')
    cara, c = c, corpo_todo; c.grupo(cara, (0, 0, sobe))
    corpo = junta(2, bola((0, -.4, 11.5), (6.3, 5.6, 7.6)), bola((0, -.4, 8), (6.6, 5.9, 5.4)))
    c.por(corpo, [OURO, TINTA], lambda p: (np.abs(p[:, 0]) > 4.4) & (np.abs((p[:, 2] % 4) - 2) < .85))
    c.por(bola((0, 2.6, 9.8), (4.3, 3.7, 6)), CREME)
    for l in (-1, 1):
        c.por(junta(1, capsula((l * 3.5, 0, 6), (l * 3.6, .6, 2.6), 2.7), bola((l * 3.6, 2, 1.9), (2.8, 3.6, 2))), OURO)
        c.por(bola((l * 3.6, 4.7, 1.8), (2, 1.2, 1.4)), CREME)
        if feliz: c.por(junta(.8, capsula((l * 5.6, 0, 15), (l * (10.6 - aceno * .4 * (l < 0)), 1.4, 19 + aceno * (l < 0)), 1.9), bola((l * (11.2 - aceno * .8 * (l < 0)), 1.6, 20.2 + 1.6 * aceno * (l < 0)), 2.3)), OURO)
        else: c.por(junta(.8, capsula((l * 5.8, .2, 15), (l * 7.6, 2.4, 10), 1.9), bola((l * 7.5, 2.9, 8.9), 2.1)), OURO)
    c.por(junta(1, rosca((0, 0, 17), 5.9, 1.8), bola((0, 5, 15), (4.4, 1.9, 2.6))), LENCO, brilho=.3)
    c.por(bola((0, 6.9, 14), 1.35), '#c8362f', brilho=.15)
    for l in (-1, 1): c.por(capsula((l * .7, 6, 13.8), (l * 2.5, 6.2, 9.4), 1.5, .7), LENCO, brilho=.25)
    pts = [(3, -5, 5), (8.5 + rabo * .5, -7, 5), (12 + rabo, -6, 9), (11.6 + rabo * 1.9, -5, 14.5)]
    for k, (a, b) in enumerate(zip(pts, pts[1:])):
        c.por(capsula(a, b, 1.75), [OURO, TINTA], (lambda k: lambda p: (np.abs(((p[:, 2] + p[:, 0] * .6) % 5) - 2.5) < .9) if k else np.zeros(len(p)))(k))
    c.por(bola((11.6 + rabo * 2, -5, 15.3), 2), TINTA)
    return c


def pinheiro(cor='#2f8f4e', neve=False, h=1.):
    c = Cena(); c.por(cone((0, 0, 0), 8, 2.4, 2), '#8a5230')
    for z, r, a in ((6, 12, 13), (13.5, 9.8, 12), (21, 7.2, 11.5)):
        def f(p, z=z, r=r, a=a):
            ang = np.arctan2(p[:, 1], p[:, 0]); return cone((0, 0, z), a, r, 1.2, 1)(p) + .7 * np.cos(ang * 7 + z)*(p[:, 2] < z + a * .55)
        c.por(f, [cor, '#f4fbff'], (lambda z, a: lambda p: p[:, 2] > z + a * .42 + 1.2 * np.sin(np.arctan2(p[:, 1], p[:, 0]) * 5))(z, a) if neve else None, ruido=.13)
    return c
def arvore(cor='#6cc04a', fruta=None):
    c = Cena(); c.por(capsula((0, 0, 0), (0, 0, 14), 2.7, 2.1), '#93592f')
    f = junta(2.2, bola((0, 0, 23), (10.5, 10.5, 9.5)), bola((-3, 7, 18), 6.4), bola((7, -3, 18), 6.4), bola((-5, -3, 27), 6), bola((4, 4, 29), 5.6))
    c.por(f, cor, ruido=.24)
    if fruta:
        for x, y, z in ((2, 10.5, 21), (10, 1, 24), (6, 7.5, 28), (-2, 12, 16), (10.5, 4, 17)): c.por(bola((x, y, z), 1.6), fruta, brilho=.1)
    return c
def arbusto(cor='#58b04a', flor=None):
    c = Cena(); c.por(junta(1.5, bola((0, 0, 4), (6.5, 6, 5)), bola((-3, 4, 3), 4), bola((4.5, -2, 3), 4)), cor, ruido=.24)
    if flor:
        for x, y, z in ((1, 5.6, 6), (5, 1, 6.5), (-3, 7.6, 4), (6.6, -2.4, 5), (0, 1, 9)): c.por(bola((x, y, z), 1.25), flor, brilho=.2)
    return c
def flores(cor='#ff8fb0'):
    c = Cena()
    for x, y, h in ((-5, 0, 6), (1, -4, 8), (3, 4, 5.5), (-2, 6, 7)):
        c.por(capsula((x, y, 0), (x, y, h), .55), '#3f9a45')
        for a in range(5): c.por(bola((x + 1.7 * np.cos(a * 1.257), y + 1.7 * np.sin(a * 1.257), h + .4), (1.15, 1.15, .9)), cor, brilho=.1)
        c.por(bola((x, y, h + 1), .95), '#ffd84a', brilho=.2)
        c.por(bola((x + 1.6, y + .8, 1.4), (1.8, .9, .8)), '#4fae4f')
    return c
def cogumelos():
    c = Cena()
    for x, y, h, r in ((-3, 1, 6, 5.4), (5, 3, 3.6, 3.6), (3, -5, 4.4, 3)):
        c.por(capsula((x, y, 0), (x, y, h), r * .36), CREME)
        c.por(menos(bola((x, y, h), (r, r, r * .85)), caixa((x, y, h - r), (r * 2, r * 2, r))), ['#e2483d', '#fff6e6'], (lambda x, y, r: lambda p: (np.sin((p[:, 0] - x) * 5.2 / r + 1) * np.sin((p[:, 1] - y) * 5.2 / r + .6) > .55))(x, y, r))
    return c
def pedras(cor='#a59a94', neve=False):
    c = Cena()
    for x, y, r, h in ((0, 0, 7, 7), (7, 3, 4.4, 4), (-3, 7, 3.6, 3)):
        c.por(junta(.8, caixa((x, y, h * .4), (r * .75, r * .7, h * .6), 1.6, 25 + x * 7), bola((x, y, h * .4), (r * .9, r * .85, h * .7))), [cor, '#f4fbff'], (lambda h: lambda p: p[:, 2] > h * .72)(h) if neve else None, ruido=.13)
    return c
def pico():
    c = Cena()
    for x, y, r, h in ((-2, -4, 17, 36), (9, 6, 11, 21), (-9, 9, 9, 15)):
        def f(p, x=x, y=y, r=r, h=h):
            a = np.arctan2(p[:, 1] - y, p[:, 0] - x); return cone((x, y, 0), h, r, 1.5, 1)(p) + .9 * np.cos(a * 5 + x) + .5 * np.cos(p[:, 2] * .8)
        c.por(f, ['#8f97ad', '#ffffff'], (lambda x, y, h: lambda p: p[:, 2] > h * .58 + 2.2 * np.sin(np.arctan2(p[:, 1] - y, p[:, 0] - x) * 6))(x, y, h), ruido=.12)
    return c
def cacto():
    c = Cena(); v = '#4fa85c'
    risco = lambda p: np.cos(np.arctan2(p[:, 1], p[:, 0]) * 9) > .72
    c.por(capsula((0, 0, 3), (0, 0, 23), 4), [v, '#358a4c'], risco)
    c.por(junta(1, capsula((2, -2, 11), (8, -8, 11), 2.4), capsula((8, -8, 11), (8, -8, 18), 2.4)), v)
    c.por(junta(1, capsula((-2, 2, 8), (-7, 7, 8), 2.3), capsula((-7, 7, 8), (-7, 7, 14), 2.3)), v)
    c.por(bola((0, 0, 27.4), (2.6, 2.6, 1.8)), '#ff7fa8', brilho=.15)
    c.por(bola((7, 6, 1.5), (3.6, 3, 2.4)), '#c98f5a', ruido=.12)
    return c
def barraca(cor='#ff7a45', luz=False):
    c = Cena(); faixa = lambda p: np.abs(np.abs(p[:, 0]) - 5) < 1.7
    c.por(telhado((0, 0, 0), 13, 13, 19, 'x'), [cor, CREME], faixa)
    c.por(telhado((12.2, 0, 0), 1.6, 5.6, 14, 'x', .2), '#ffcf5e' if luz else '#5a2f33', brilho=.45 if luz else 0)
    c.por(capsula((14.2, -7.4, 1), (14.2, -1, 15), 1.5, .7), cor); c.por(capsula((14.2, 7.4, 1), (14.2, 1, 15), 1.5, .7), cor)
    c.por(capsula((-13.4, 0, 19.4), (14.6, 0, 19.4), .9), '#a8683a')
    return c
def casa(parede='#ffe3b5', teto='#d8583f'):
    c = Cena(); c.por(caixa((0, 0, 8), (11, 10, 8), .5), parede)
    c.por(telhado((0, 0, 15.4), 13, 13.4, 13, 'x'), [teto, '#b8432f'], lambda p: (np.floor(p[:, 2] / 2.6) % 2) == 1, ruido=.1)
    c.por(menos(telhado((11.2, 0, 15.4), 1, 10, 9.6, 'x', .1), caixa((0, 0, 0), (1, 1, 1))), parede)
    c.por(caixa((11.4, 2.6, 5), (.7, 2.9, 5), .3), '#8d5530'); c.por(bola((12.3, 4.4, 5), .6), '#ffd84a')
    c.por(caixa((11.4, -5.2, 9), (.6, 2.5, 2.8), .2), '#8fdcff', brilho=.2)
    for x in (-5, 4): c.por(caixa((x, 10.4, 9), (2.6, .6, 2.8), .2), '#8fdcff', brilho=.1); c.por(caixa((x, 11, 5.6), (3.2, 1, 1), .3), '#a8683a'); c.por(bola((x - 1.4, 11.4, 7), 1.2), '#ff7fa8'); c.por(bola((x + 1.4, 11.4, 7), 1.2), '#ffd84a')
    c.por(caixa((-6, -4, 28), (2, 2, 5), .4), '#b98a78')
    return c
def palmeira():
    c = Cena(); pts = [(0, 0, 0), (1.5, -1.5, 9), (1, -1, 18), (-1.5, 1.5, 27)]
    for a, b in zip(pts, pts[1:]): c.por(capsula(a, b, 2.1, 1.8), ['#b07a45', '#8d5a33'], lambda p: (p[:, 2] % 3.6) < 1)
    for k in range(7):
        a = k * .898 + .3; dx, dy = np.cos(a), np.sin(a); q = [(-1.5, 1.5, 28), (-1.5 + dx * 7, 1.5 + dy * 7, 30.5), (-1.5 + dx * 13, 1.5 + dy * 13, 24.5)]
        c.por(junta(1, capsula(q[0], q[1], 1.4, 2.1), capsula(q[1], q[2], 2.1, .6)), '#4bb35a', ruido=.16)
    for d in ((1.6, 1.2), (-1, 3.4), (.6, -1)): c.por(bola((-1.5 + d[0], 1.5 + d[1], 26.4), 1.9), '#8a5232')
    return c
def guardasol():
    c = Cena(); c.por(capsula((0, 0, 0), (0, 0, 21), .8), CREME)
    c.por(menos(bola((0, 0, 15), (13, 13, 9)), bola((0, 0, 13.4), (13, 13, 9))), ['#ff6b5e', '#fff6e6'], lambda p: np.floor(np.arctan2(p[:, 1], p[:, 0]) / (np.pi / 4)) % 2 == 0)
    c.por(caixa((5, 9, .5), (8, 4.4, .6), .3), ['#4fc3e8', '#fff6e6'], lambda p: (p[:, 0] % 4) < 1.4)
    c.por(bola((-9, 8, 2.6), 2.8), ['#ffd84a', '#ff6b5e'], lambda p: np.arctan2(p[:, 1] - 8, p[:, 0] + 9) % 2 < 1)
    return c
def caiaque(cor='#ff7a45'):
    c = Cena(); c.por(menos(bola((0, 0, 2), (17, 5, 4)), bola((0, 0, 5.6), (7, 3, 3.2))), [cor, CREME], lambda p: np.abs(np.abs(p[:, 0]) - 11.5) < 1.2)
    c.por(capsula((-8, 9, 3), (7, -6, 9), .7), '#b07a45'); c.por(bola((-9, 10, 2.6), (2.4, 2.4, .9)), '#ffd84a'); c.por(bola((8, -7, 9.4), (2.4, 2.4, .9)), '#ffd84a')
    return c
def barco():
    c = Cena(); c.por(menos(bola((0, 0, 4), (14, 7, 6)), caixa((0, 0, 11), (20, 20, 6), .1)), ['#c9713d', CREME], lambda p: p[:, 2] > 3.4)
    c.por(capsula((0, 0, 4), (0, 0, 32), .9), '#8d5530')
    def vela(p): return np.maximum(np.maximum(np.abs(p[:, 1]) - .8, 9 - p[:, 2]), np.maximum((p[:, 0] - 1.4) * .9 + (p[:, 2] - 30) * .43, 1.4 - p[:, 0]))
    c.por(vela, ['#fff6e6', '#ffb84a'], lambda p: np.abs(p[:, 2] - 16) < 1.7)
    c.por(lambda p: vela(np.stack([-p[:, 0] * 1.35, p[:, 1], p[:, 2] + 3], 1)) * .7, '#ffe3b5')
    return c
def peixe(cor='#ff9f43'):
    c = Cena(); c.por(bola((0, 0, 9), (6, 3, 4)), [cor, CREME], lambda p: np.abs(p[:, 0] - .5) < 1.1)
    c.por(junta(.6, capsula((-5, 0, 9), (-9, 0, 12), 1.2, 1.9), capsula((-5, 0, 9), (-9, 0, 6), 1.2, 1.9)), cor); c.por(capsula((-1, 0, 12), (-3, 0, 14.5), 1.4, .8), cor)
    c.por(bola((3.6, 2.4, 10), 1), '#2a1418')
    c.por(rosca((0, 0, .3), 7, .8, .4), '#dff6ff', brilho=.3); c.por(bola((6, 5, 4), 1), '#dff6ff', brilho=.3); c.por(bola((-4, 7, 3), .8), '#dff6ff', brilho=.3)
    return c
def boia():
    c = Cena(); c.por(cone((0, 0, 0), 5, 6.5, 6, 1.5), '#e2483d'); c.por(cone((0, 0, 5), 13, 3.8, 1.6), ['#e2483d', '#fff6e6'], lambda p: (p[:, 2] % 6) < 3); c.por(bola((0, 0, 20), 2.3), '#ffe14d', brilho=.35)
    c.por(rosca((0, 0, .2), 8.4, .7, .4), '#dff6ff', brilho=.3); return c
def ninfeias():
    c = Cena()
    for x, y, r in ((-6, 0, 5.4), (5, 4, 4.6), (4, -7, 3.8)): c.por(menos(cone((x, y, 0), 1.3, r, r, .4), caixa((x + r, y + r, 1), (r * .9, r * .9, 3), .1, 0)), '#56b06a')
    for a in range(6): c.por(bola((-6.5 + 1.6 * np.cos(a), -.5 + 1.6 * np.sin(a), 2.6), (1.1, 1.1, 1.7)), '#ffa9c6', brilho=.12)
    c.por(bola((-6.5, -.5, 3.2), 1.2), '#ffe14d', brilho=.2); return c
def juncos():
    c = Cena()
    for x, y, h in ((-4, 0, 17), (0, 3, 21), (3, -3, 15), (5, 2, 18), (-1, -4, 13)):
        c.por(capsula((x, y, 0), (x + .8, y, h), .7, .5), '#4f9a4a')
        if h > 14: c.por(capsula((x + .7, y, h - 3), (x + .9, y, h + 1.4), 1.4), '#8d5530')
        c.por(capsula((x + .5, y + 1, 0), (x + 3.5, y + 2.5, h * .6), .9, .3), '#67b55a')
    return c
def poste():
    c = Cena(); c.por(cone((0, 0, 0), 3, 3, 2), '#4c4560'); c.por(capsula((0, 0, 2), (0, 0, 24), 1), '#4c4560'); c.por(caixa((0, 0, 27), (2.6, 2.6, 3), .5), '#ffe28a', brilho=.5); c.por(cone((0, 0, 30), 4, 4.2, .6), '#4c4560'); return c
def lampiao():
    c = Cena(); c.por(cone((0, 0, 0), 2, 3.6, 3), '#a8683a'); c.por(cone((0, 0, 2), 6, 2.8, 2.8), '#ffd76a', brilho=.55); c.por(cone((0, 0, 8), 3, 3.8, 1), '#a8683a'); return c
def tronco():
    c = Cena(); c.por(capsula((-9, 0, 3.6), (9, 0, 3.6), 3.7), ['#a3663a', '#e8bd84'], lambda p: p[:, 0] > 10.6, ruido=.14); return c
def toco():
    c = Cena(); c.por(cone((0, 0, 0), 8, 7, 5.6), ['#a3663a', '#e8bd84', '#c9935c'], lambda p: np.where(p[:, 2] > 7.4, 1 + (np.hypot(p[:, 0], p[:, 1]) % 2.6 < .9), 0), ruido=.1); c.por(bola((5, 4, 1.4), (3, 2, 1.6)), '#58b04a', ruido=.2); return c
def lenha():
    c = Cena()
    for k in range(9): a = k * .698; c.por(bola((10 * np.cos(a), 10 * np.sin(a), 1.6), (2.7, 2.7, 2.2)), '#9b929c')
    for k in range(4): a = k * .785 + .2; c.por(capsula((-7 * np.cos(a), -7 * np.sin(a), 2), (7 * np.cos(a), 7 * np.sin(a), 3.2), 1.6), '#8d5530')
    return c
def bandeira(cor='#ffbf1f', q=0):
    c = Cena(); c.por(capsula((0, 0, 0), (0, 0, 32), 1.1), CREME); c.por(bola((0, 0, 33), 1.9), '#ffe14d')
    c.por(lambda p: caixa((0, 0, 0), (.9, 9, 5.6), .4)(np.stack([p[:, 0] - 1.3 * np.sin(p[:, 1] * .45 + 2 * np.pi * q) * np.clip(-p[:, 1] / 9, .15, 1.2), p[:, 1] + 9.6, p[:, 2] - 25.5], 1)) * .8, cor, brilho=.28); return c
def cerca():
    c = Cena()
    for y in (-9, 0, 9): c.por(caixa((0, y, 4.5), (1.2, 1.2, 4.7), .5), '#fff1d2')
    for z in (3.4, 6.8): c.por(caixa((0, 0, z), (.6, 12, .9), .3), '#fff1d2')
    return c
def castelo():
    c = Cena(); a = '#edc27a'; c.por(caixa((0, 0, 3), (7, 7, 3.4), .5), a, ruido=.16)
    for x, y in ((-6, -6), (-6, 6), (6, -6), (6, 6)): c.por(cone((x, y, 0), 9, 3, 2.8), a, ruido=.16); c.por(cone((x, y, 9), 4, 3.2, .3), '#e0a85c', ruido=.16)
    c.por(capsula((0, 0, 5), (0, 0, 14), .5), '#8d5530'); c.por(caixa((0, -2.4, 12.4), (.4, 2.2, 1.6), .2), '#ff6b5e'); return c

def nuvem(k=0):
    c = Cena(luz=.62)
    q = [((0, 0, 6), (9, 9, 7)), ((-8, 8, 5), (7, 7, 5)), ((9, -9, 5), (6.5, 6.5, 4.6)), ((5, 4, 4), (6, 6, 4))] if not k else [((0, 0, 5), (7, 7, 5.4)), ((7, -7, 4), (5, 5, 3.6)), ((-6, 6, 4), (5, 5, 3.6))]
    c.por(junta(2, *[bola(a, b) for a, b in q]), '#eaf6ff'); return c
def lua():
    c = Cena(luz=.5); c.por(bola((0, 0, 0), 11), ['#ffeeb8', '#f2cf86'], lambda p: (np.linalg.norm(p - np.array([5, 8, 5]), axis=1) < 3.4) | (np.linalg.norm(p - np.array([9, 4, -3]), axis=1) < 2.4) | (np.linalg.norm(p - np.array([3, 9, -4]), axis=1) < 1.8), brilho=.1); return c
def chamas(q, tam=1.):
    """fogo: três línguas que dançam; q é a fase (0 a 1)"""
    c = Cena(luz=1.)
    def lingua(x, y, h, r, f):
        a = 2 * np.pi * q; w = np.sin(a + f) * 1.3; m = np.cos(a + f) * 1.4 + np.sin(2 * a + f) * .9
        return junta(1.4, bola((x, y, 3.4), (r, r, 3.6)), capsula((x, y, 4), (x + w, y - w, h * .62 + m), r * .82, r * .5), capsula((x + w, y - w, h * .62 + m), (x + w * .2, y - w * .2, h + m * 1.6), r * .5, .5))
    f = junta(1.2, lingua(0, 0, 21, 5, 0), lingua(-2.6, 2.6, 12, 3.4, 2), lingua(2.8, -2.8, 13.5, 3.4, 4))
    def cor(p):
        d = np.hypot((p[:, 0] - p[:, 1]) / 1.41, 0) + p[:, 2] * .36
        return np.clip(np.floor(d / 2.1), 0, 3)
    c.por(f, ['#fff3b0', '#ffd24a', '#ff9a2e', '#f2602a'], cor); g = Cena(luz=1.); g.grupo(c, esc=tam); return g
def bloco(cor, quadrado=False, r=10.):
    c = Cena(); a = r * 1.32
    f = caixa((0, 0, 3.6), (a, a, 3.6), 1.6) if quadrado else cone((0, 0, 0), 7.2, r * 1.42, r * 1.42, 1.6)
    borda = (lambda p: np.maximum(np.abs(p[:, 0]), np.abs(p[:, 1])) > a - 2.6) if quadrado else (lambda p: np.hypot(p[:, 0], p[:, 1]) > r * 1.42 - 2.6)
    c.por(f, [cor, clarear(cor, .35)], lambda p: borda(p) & (p[:, 2] > 5.6))
    return c
L = 19.8
def clarear(c, t):
    from iso import rgb
    return '#%02x%02x%02x' % tuple(int(v + (255 - v) * t) for v in rgb(c))
def ladrilho(tipo):
    c = Cena(luz=.45)
    if tipo == 'terra':
        c.por(caixa((0, 0, .2), (L / 2 + .4, L / 2 + .4, 1.3), .3), '#ecc489', ruido=.1)
        for x, y, r in ((-5, 4, 1.7), (4, -5, 1.3), (5, 5, 1)): c.por(bola((x, y, 1.4), (r, r, .7)), '#d3a468')
    if tipo == 'areia':
        c.por(caixa((0, 0, .2), (L / 2 + .4, L / 2 + .4, 1.3), .3), '#cf9f62', ruido=.12)
    if tipo == 'tabua':
        for k in range(4): c.por(caixa((-7.4 + k * 4.95, 0, 1), (2.25, L / 2 + .3, 1.2), .3), ['#d6965a', '#c98549'][k % 2], ruido=.08)
        c.por(caixa((0, 0, -.8), (L / 2, 3, 1), .2), '#8d5530')
    if tipo == 'pedra':
        c.por(caixa((0, 0, -.4), (L / 2 + .4, L / 2 + .4, 1), .2), '#8f8794')
        for x, y, m, n in ((-4.9, -4.9, 4.5, 4.5), (5, -4.9, 4.4, 4.5), (-5, 5, 4.4, 4.4), (4.9, 4.9, 4.5, 4.4)): c.por(caixa((x, y, .6), (m, n, 1.2), .9), '#d9d0cf', ruido=.08)
    return c
def terreno(n, topo, terra='#b98555', h=9):
    """pedaço de chão flutuante, como um quarto isométrico"""
    c = Cena(); m = n * L / 2
    c.por(caixa((0, 0, -h / 2 - .2), (m, m, h / 2 + .2), 1.2), [topo, terra, '#8f5f3e'], lambda p: np.where(p[:, 2] > -2.4 - 1.1 * np.abs(np.sin((p[:, 0] - p[:, 1]) * .42)), 0, np.where(np.sin(p[:, 0] * .9 + p[:, 1] * .9) * np.sin(p[:, 2] * 1.4) > .72, 2, 1)))
    r, pin, b, ru = c.mats[0]; r2 = rampa(clarear(topo, .13))
    c.mats[0] = ([r[0], r[1], r[2], r2], lambda p: np.where((pin(p) == 0) & (p[:, 2] > -.6) & ((np.floor(p[:, 0] / L) + np.floor(p[:, 1] / L)) % 2 == 0), 3, pin(p)), b, .1)
    return c

def capim(cor='#5cb544'):
    c = Cena()
    for x, y, h, i in ((-3.4, 1, 8, -1.6), (-1, -1.6, 11, -.5), (1, 1.6, 12, .8), (3, -1, 9, 1.8), (4.6, 2, 6, 2)): c.por(capsula((x, y, 0), (x + i, y - i, h), 1.15, .35), cor)
    return c
def ave(q):
    """voa para a direita da tela"""
    c = Cena(luz=.55); z = 30 + np.sin(2 * np.pi * q) * -.8; a = np.sin(2 * np.pi * q + 1.2) * .9
    c.por(junta(.8, capsula((-3, 0, z), (2, 0, z + .3), 1.5, 1.7), bola((3.6, 0, z + .9), 1.6)), '#fff6e6'); c.por(capsula((4.9, 0, z + .8), (6.4, 0, z + .4), .7, .3), '#ff9f43')
    c.por(capsula((-3.4, 0, z), (-6, 0, z + .3), 1, 1.1), '#8fa3bd')
    for l in (-1, 1): c.por(junta(.5, capsula((.4, l, z + .6), (-.2, l * 4.4, z + .6 + 4 * a), 1.2, 1.1), capsula((-.2, l * 4.4, z + .6 + 4 * a), (-1.8, l * 8, z + .6 + 5.4 * a), 1.1, .4)), ['#fff6e6', '#5b6b86'], lambda p: np.abs(p[:, 1]) > 6)
    return c
