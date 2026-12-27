"""Motor da arte isométrica: formas simples em 3D viram pixels com pontilhado de transição."""
import colorsys
import numpy as np

S30, C30, R2 = .5, 3 ** .5 / 2, 2 ** .5
DIREITA = np.array([1, -1, 0]) / R2
CIMA = np.array([-S30 / R2, -S30 / R2, C30])
FUNDO = np.array([-C30 / R2, -C30 / R2, -S30])
SOL = np.array([-.12, .72, .82]); SOL = SOL / np.linalg.norm(SOL)
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def rampa(base, n=7):
    """Do escuro (puxando para o roxo) ao claro (puxando para o amarelo)."""
    h, s, v = colorsys.rgb_to_hsv(*[c / 255 for c in rgb(base)])
    r = []
    for i in range(n):
        t = i / (n - 1) - 2 / 3
        alvo = .73 if t < 0 else .14
        d = ((alvo - h + .5) % 1) - .5
        hh = (h + d * min(abs(t) * .34, .2)) % 1
        vv = min(1, v * (1 + t * .95)) if t < 0 else min(1, v + (1 - v) * t * 1.6)
        ss = min(1, s * (1 + (-t) * .35)) if t < 0 else s * (1 - t * 1.15)
        r.append([round(c * 255) for c in colorsys.hsv_to_rgb(hh, max(ss, 0), max(vv, 0))])
    return np.array(r)


# ---------- formas (recebem pontos p[N,3]) ----------
def _v(*a): return np.array(a, float)
def bola(c, r):
    c, r = _v(*c), (_v(*r) if np.ndim(r) else _v(r, r, r))
    def f(p):
        q = (p - c) / r; k = np.linalg.norm(q, axis=1); k2 = np.linalg.norm(q / r, axis=1) + 1e-9
        return k * (k - 1) / k2
    return f
def caixa(c, m, arred=.6, giro=0):
    c, m = _v(*c), _v(*m) - arred
    def f(p):
        q = girar(p - c, giro); q = np.abs(q) - m
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - arred
    return f
def capsula(a, b, r, r2=None):
    a, b = _v(*a), _v(*b); ab = b - a; r2 = r if r2 is None else r2
    def f(p):
        t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
        return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (r + (r2 - r) * t)
    return f
def cone(c, alt, r1, r2, arred=.5):
    """tronco de cone em pé: raio r1 embaixo, r2 em cima"""
    c = _v(*c)
    def f(p):
        q = p - c; z = q[:, 2]; t = np.clip(z / alt, 0, 1); raio = r1 + (r2 - r1) * t - arred
        d = np.stack([np.hypot(q[:, 0], q[:, 1]) - raio, np.abs(z - alt / 2) - alt / 2 + arred], 1)
        return (np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - arred) * .8
    return f
def rosca(c, R, r, achata=1):
    c = _v(*c)
    def f(p):
        q = p - c
        return np.hypot(np.hypot(q[:, 0], q[:, 1]) - R, q[:, 2] / achata) - r
    return f
def telhado(c, meia, larg, alt, eixo='x', arred=.4):
    """prisma triangular deitado: barraca e telhado"""
    c = _v(*c); n = np.hypot(larg, alt)
    def f(p):
        q = p - c; a, b = (q[:, 0], q[:, 1]) if eixo == 'x' else (q[:, 1], q[:, 0])
        d = (np.abs(b) * alt + (q[:, 2] - alt) * larg) / n
        return np.maximum(np.maximum(d, -q[:, 2]), np.abs(a) - meia) - arred
    return f
def girar(p, g):
    if not g: return p
    c, s = np.cos(np.radians(g)), np.sin(np.radians(g))
    return np.stack([p[:, 0] * c + p[:, 1] * s, -p[:, 0] * s + p[:, 1] * c, p[:, 2]], 1)
def junta(k, *fs):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]:
            e = g(p); h = np.clip(.5 + .5 * (e - d) / k, 0, 1); d = e * (1 - h) + d * h - k * h * (1 - h)
        return d
    return f
def menos(a, b): return lambda p: np.maximum(a(p), -b(p))


class Cena:
    def __init__(s, sol=1., luz=.36, tinta=None): s.itens, s.mats, s.pontos, s.sol, s.luz, s.tinta = [], [], [], sol, luz, tinta
    def por(s, forma, cor, pinta=None, brilho=0, ruido=0., centro=None, raio=None):
        """pinta: função(p) -> índice em cor (lista de cores)"""
        cores = [cor] if isinstance(cor, str) else cor
        s.itens.append((forma, len(s.mats), centro, raio)); s.mats.append(([rampa(c) for c in cores], pinta, brilho, ruido)); return s
    def grupo(s, outra, em=(0, 0, 0), esc=1, giro=0):
        em = _v(*em)
        for f, m, *_ in outra.itens:
            r, pin, b, ru = outra.mats[m]
            loc = lambda p: girar(p - em, giro) / esc
            s.itens.append(((lambda f: lambda p: f(loc(p)) * esc)(f), len(s.mats), None, None))
            s.mats.append((r, (lambda pin: (lambda p: pin(loc(p))))(pin) if pin else None, b, ru))
        return s
    def dobrado(s, q, k, h):
        """a mesma cena curvada pelo vento: q é a fase (0 a 1), k quantos pixels o topo anda, h a altura"""
        c = Cena(s.sol, s.luz, s.tinta); c.mats = list(s.mats); c.pontos = s.pontos; w = 2 * np.pi * q
        def loc(p):
            z = np.clip(p[:, 2] / h, 0, 1.3); d = k * z ** 1.5 * np.sin(w) + min(k, 1.) * .4 * z * np.sin(p[:, 2] * .9 + p[:, 0] * .5 + w)
            return p - d[:, None] * DIREITA
        for f, m, *_ in s.itens: c.itens.append(((lambda f: lambda p: f(loc(p)) * .9)(f), m, None, None))
        c.mats = [(r, (lambda pin: lambda p: pin(loc(p)))(pin) if pin else None, b, ru) for r, pin, b, ru in s.mats]
        return c
    def ponto(s, c, forca, raio, cor='#ffb347'): s.pontos.append((_v(*c), forca, raio, rgb(cor))); return s
    def dist(s, p):
        d = np.full(len(p), 1e6); m = np.zeros(len(p), int)
        for f, k, *_ in s.itens:
            e = f(p); q = e < d; d = np.where(q, e, d); m = np.where(q, k, m)
        return d, m
    def d(s, p):
        r = s.itens[0][0](p)
        for f, *_ in s.itens[1:]: r = np.minimum(r, f(p))
        return r

    def render(s, larg, alt, pe, esc=1., sombra=True, contorno=True, passos=70):
        """larg x alt em pixels; pe = pixel (x, y) onde fica a origem do mundo; esc = pixels por unidade"""
        X, Y = np.meshgrid(np.arange(larg), np.arange(alt)); fx, fy = X.ravel(), Y.ravel()
        o = ((fx + .5 - pe[0]) / esc)[:, None] * DIREITA + (-(fy + .5 - pe[1]) / esc)[:, None] * CIMA - FUNDO * 260
        n = larg * alt; t = np.full(n, 100.); vivo = np.ones(n, bool); bateu = np.zeros(n, bool)
        for _ in range(passos * 2):
            i = np.where(vivo)[0]
            if not len(i): break
            d = s.d(o[i] + t[i][:, None] * FUNDO); t[i] += d * .92
            b = d < .06 / esc; bateu[i[b]] = True; vivo[i[b | (t[i] > 460)]] = False
        img = np.zeros((n, 4), np.uint8); prof = np.where(bateu, t, 1e4).reshape(alt, larg)
        i = np.where(bateu)[0]; p = o[i] + t[i][:, None] * FUNDO
        _, m = s.dist(p); e = .12
        N = np.stack([s.d(p + v) - s.d(p - v) for v in np.eye(3) * e], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        def sombreado(q, ate=60):
            tt = np.full(len(q), .8); r = np.ones(len(q))
            for _ in range(28):
                h = s.d(q + tt[:, None] * SOL); r = np.minimum(r, np.clip(7 * h / tt, 0, 1)); tt += np.clip(h, .5, 6)
            return r
        sb = sombreado(p + N * .3)
        ao = np.clip(.55 + .45 * s.d(p + N * 3.2) / 3.2, 0, 1)
        dif = np.clip(N @ SOL, 0, 1) * (.25 + .75 * sb)
        ton = (s.luz + (1 - s.luz) * dif * 1.02) * ao * s.sol
        quente = np.zeros(len(p))
        for c, forca, raio, _c in s.pontos:
            v = c - p; dd = np.linalg.norm(v, axis=1); k = np.clip(1 - dd / raio, 0, 1) ** 1.4 * forca * (.35 + .65 * np.clip((N * v).sum(1) / (dd + 1e-6), 0, 1))
            ton = ton + k; quente = np.maximum(quente, np.clip(k * 1.1, 0, 1))
        cor = np.zeros((len(p), 3)); bay = BAYER[fy[i] % 4, fx[i] % 4]
        for k, (rampas, pinta, brilho, ruido) in enumerate(s.mats):
            q = np.where(m == k)[0]
            if not len(q): continue
            qual = pinta(p[q]).astype(int) if pinta else np.zeros(len(q), int)
            v = ton[q] + brilho
            if ruido:
                c3 = np.floor(p[q] / 1.6); h = np.sin(c3 @ np.array([12.99, 78.23, 37.7])) * 43758.5; v = v + (h - np.floor(h) - .5) * ruido
            idx = np.clip(np.floor(v * 6 + (bay[q] - .5) * .95), 0, 6).astype(int)
            for j, r in enumerate(rampas):
                w = qual == j; cor[q[w]] = r[idx[w]]
        if s.tinta:  # noite: tinge de azul o que o fogo não alcança
            base, qn = s.tinta; g = (np.floor(quente * 5 + bay) / 5).clip(0, 1)[:, None]
            cor = cor * (1 - qn) * (1 - g) + np.array(rgb(base)) * qn * (1 - g) + g * (cor * .72 + np.array([255, 140, 50]) * .28)
        img[i, :3] = cor.clip(0, 255); img[i, 3] = 255
        img = img.reshape(alt, larg, 4)
        if contorno:
            a = img[..., 3] > 0; M = np.pad(a, 1); viz = M[:-2, 1:-1] & M[2:, 1:-1] & M[1:-1, :-2] & M[1:-1, 2:]
            b = a & ~viz; img[b, :3] = (img[b, :3] * .42 + np.array([46, 20, 34]) * .3).astype(np.uint8)
            P = np.pad(prof, 1, constant_values=1e4); salto = np.zeros_like(a)
            for q in (P[:-2, 1:-1], P[2:, 1:-1], P[1:-1, :-2], P[1:-1, 2:]): salto |= (prof - q > 3.2)
            c = a & salto & ~b; img[c, :3] = (img[c, :3] * .72).astype(np.uint8)
        if sombra:
            j = np.where(~bateu)[0]; tz = (0 - o[j][:, 2]) / FUNDO[2]; q = o[j] + tz[:, None] * FUNDO
            sh = sombreado(q + _v(0, 0, .2)); w = sh < .35 + .3 * BAYER[fy[j] % 4, fx[j] % 4]
            f = img.reshape(-1, 4); f[j[w]] = [40, 24, 60, 78]
        return img


def aparar(img):
    ys, xs = np.where(img[..., 3] > 0); return img[ys.min():ys.max() + 1, xs.min():xs.max() + 1], xs.min(), ys.min()
