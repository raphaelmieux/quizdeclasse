"""Peças de pontos da interface: placas dos botões (usadas por tools/arte.py) e o letreiro da entrada.

O letreiro só é refeito a pedido: python3 tools/pecas.py caminho/CinzelDecorative-Bold.ttf
A fonte Cinzel Decorative tem licença livre (OFL) e não precisa ficar no projeto."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, K = 172, 104, 8  # tamanho da tela em pontos e folga do recorte
def hexa(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
TINTA = hexa('#35180c')


def viz(m,dy,dx):
    p=np.pad(m,5);return p[5+dy:5+dy+H,5+dx:5+dx+W]
def gordo(m,n=1,quad=False):
    for _ in range(n):
        r=m.copy()
        for d in((0,1),(0,-1),(1,0),(-1,0))+(((1,1),(1,-1),(-1,1),(-1,-1)) if quad else ()): r|=viz(m,*d)
        m=r
    return m
def letra(ttf, t, cx, topo, alt, larg=None, lim=.46, esq=None):
    """texto com a altura de maiúscula 'alt' em pontos, centrado em cx; larg estica na horizontal"""
    f=ImageFont.truetype(ttf,1000);a=f.getbbox('I');h=a[3]-a[1];f=ImageFont.truetype(ttf,int(1000*alt*K/h))
    b=f.getbbox(t);im=Image.new('L',(b[2]-b[0]+4,b[3]-b[1]+4));ImageDraw.Draw(im).text((2-b[0],2-b[1]),t,font=f,fill=255)
    i=f.getbbox('I');sobe=(i[1]-b[1])/K
    w=larg*K if larg else im.width;im=im.resize((int(w),im.height),1)
    g=Image.new('L',(W*K,H*K));x=int(cx*K-w/2) if esq is None else int(esq*K);g.paste(im,(x,int((topo-sobe)*K)))
    return np.asarray(g.resize((W,H),Image.BOX))/255>lim
def poli(ps,lim=.5):
    g=Image.new('L',(W*K,H*K));d=ImageDraw.Draw(g)
    for p in ps:d.polygon([(x*K,y*K) for x,y in p],fill=255)
    return np.asarray(g.resize((W,H),Image.BOX))/255>lim
def degrade(cores,y0,y1):
    """faixas de cor com pontilhado entre elas"""
    c=np.array([hexa(x) for x in cores],float);yy,xx=np.mgrid[:H,:W];t=np.clip((yy-y0)/(y1-y0),0,.999)*(len(c)-1)
    bay=np.array([[0,2],[3,1]])/4+.125;i=np.floor(t+bay[yy%2,xx%2]-.0).astype(int);return c[np.clip(i,0,len(c)-1)]
class T:
    def __init__(s): s.a=np.zeros((H,W,4),np.uint8)
    def p(s,m,c):
        c=np.array(c);s.a[m,:3]=c[m] if c.ndim==3 else c;s.a[m,3]=255
    def metal(s,m,cores,y0,y1,luz,som,aro,n=1,fundo=2):
        """aro claro em volta, contorno de tinta por fora e espessura embaixo"""
        ar=gordo(m,n);fo=gordo(ar,1,True);ex=fo.copy()
        for k in range(1,fundo+1): ex|=viz(fo,-k,0)
        s.p(ex,TINTA);s.p(ar,degrade(aro,y0,y1));s.p(m,degrade(cores,y0,y1))
        s.p(m&~viz(m,-1,0),hexa(luz));s.p(m&~viz(m,1,0),hexa(som))
    def plano(s,m,c,luz=None,som=None,cont=True):
        if cont:s.p(gordo(m,1),TINTA)
        s.p(m,hexa(c) if isinstance(c,str) else c)
        if luz:s.p(m&~viz(m,-1,0),hexa(luz))
        if som:s.p(m&~viz(m,1,0),hexa(som))
def raio(cx,cy,a,r,l):
    c,s=np.cos(a),np.sin(a);return [(cx+c*r,cy+s*r),(cx-s*l+c*l,cy+c*l+s*l),(cx,cy),(cx+s*l+c*l,cy-c*l+s*l)]
def meio(cx,cy,a,r,l,lado):
    c,s=np.cos(a),np.sin(a);k=lado*l;return [(cx+c*r,cy+s*r),(cx-s*k+c*l,cy+c*k+s*l),(cx,cy)]
def rosa(t,cx,cy,R,cl,es,cl2,es2):
    q=np.pi/4
    t.p(gordo(poli([raio(cx,cy,i*q,R*(.62 if i%2 else 1),R*.17) for i in range(8)]),1,True),TINTA)
    for i in (1,3,5,7,0,2,4,6):
        for l in(1,-1): t.p(poli([meio(cx,cy,i*q,R*(.62 if i%2 else 1),R*.17,l)]),hexa((cl if l>0 else es) if i%2==0 else (cl2 if l>0 else es2)))
def folha(t,x,y,a,n=7):
    c,s=np.cos(a),np.sin(a);f=lambda u,v:(x+c*u-s*v,y+s*u+c*v)
    t.plano(poli([[f(0,0),f(n*.35,n*.3),f(n,0),f(n*.35,-n*.3)]]),'#4fae54','#8fd66a','#2f7d45')
def faixa(t,cx,y,c,l,s):
    t.plano(poli([[(cx-15,y-2),(cx-9,y-2),(cx-9,y+5),(cx-15,y+5),(cx-12,y+1.5)],[(cx+15,y-2),(cx+9,y-2),(cx+9,y+5),(cx+15,y+5),(cx+12,y+1.5)]]),s)
    t.plano(poli([[(cx-10,y-4),(cx+10,y-4),(cx+10,y+4),(cx-10,y+4)]]),c,l,s)
    D=['..#.....','..#..##.','.##.#..#','#.#.####','#.#.#...','.##..##.'];m=np.zeros((H,W),bool)
    for j,r in enumerate(D):
        for i,ch in enumerate(r):
            if ch=='#': m[int(y)-3+j,int(cx)-4+i]=True
    t.p(m,hexa('#fff8e6'))
def circ(cx,cy,r,n=72): return poli([[(cx+r*np.cos(k*2*np.pi/n),cy+r*np.sin(k*2*np.pi/n)) for k in range(n)]])
def estrela(t,cx,cy,camadas,giro=0):
    """camadas de fora para dentro: (n pontas, desvio, raio, largura, clara, escura)"""
    al=np.zeros((H,W),bool)
    for n,dv,R,l,_,_ in camadas: al|=poli([raio(cx,cy,giro+(k+dv)*2*np.pi/n,R,l) for k in range(n)],.4)
    ex=gordo(al,1,True);t.p(ex|viz(ex,-1,0)|viz(ex,-2,0),TINTA)
    for n,dv,R,l,cl,es in camadas:
        cam=poli([raio(cx,cy,giro+(k+dv)*2*np.pi/n,R,l) for k in range(n)],.4);t.p(gordo(cam),TINTA)
        for k in range(n):
            a=giro+(k+dv)*2*np.pi/n
            for s,c in((1,cl),(-1,es)): t.p(poli([meio(cx,cy,a,R,l,s)],.45),hexa(c))
def anel(t,cx,cy,r,e,cl,es):
    m=circ(cx,cy,r)&~circ(cx,cy,r-e);t.p(gordo(m),TINTA);t.p(m,degrade([cl,es],cy-r,cy+r))
def letreiro(ttf):
    """Quiz de Classe com uma rosa dos ventos de mapa antigo, girada, atrás do Q"""
    D = 21; t = T(); o = ['#fff3b8', '#ffdf6a', '#fbba00', '#e08f0a', '#b8650f']; aro = ['#fff8e6', '#f0d9a8', '#c9964a']; cx, cy, g = 52, 20 + D, np.radians(-14)
    estrela(t, cx, cy, [(4, .5, 31, 8, '#8fd3f0', '#1f6fc0')], g); anel(t, cx, cy, 27, 3, '#fff8e6', '#c9964a')
    estrela(t, cx, cy, [(4, .5, 34, 7, '#8fd3f0', '#1f6fc0'), (4, 0, 39, 10, '#fff8e6', '#c9321a')], g)
    t.p(circ(cx, cy, 12.5), degrade(['#a8301c', '#6b1a12'], cy - 10, cy + 10)); rosa(t, cx + .5, cy - .5, 8, '#fff8e6', '#e0a020', '#f7c948', '#a4600c')
    t.a[:, 82:] = 0
    for x, y, a in ((118, 43, -.5), (125, 42, .55), (131, 43, -.55), (138, 42, .5), (144, 43, -.45)): folha(t, x, y + D, a, 8)
    c = letra(ttf, 'Classe', 86, 49 + D, 23, larg=150); u = letra(ttf, 'uiz', 0, 10 + D, 25, larg=62, esq=75); q = letra(ttf, 'Q', 0, 6 + D, 30, esq=32)
    for m, y in ((c, (48, 74)), (u, (9, 36)), (q, (5, 38))): t.metal(m, o, y[0] + D, y[1] + D, '#fffbe0', '#a4540c', aro)
    faixa(t, 104, 42.5 + D, '#c94f1a', '#e8742e', '#8e3410'); return t.a



CORES=dict(ouro=('#ffe57a','#fdc21a','#e9a00c','#fff6c9','#b8650f','#8a4b1c','#d98c0a'),creme=('#ffffff','#fff8e6','#f3e5c0','#ffffff','#d2b57c','#a9803f','#ead7a8'),
 certo=('#e6fbd9','#c3edb0','#9bdc88','#f4ffe9','#4c9a45','#2f7d45','#9bd488'),errado=('#ffece4','#ffd0c0','#f7ab96','#fff4ee','#c2472f','#8e2a18','#f2a995'),
 sel=('#ffffff','#d8ecff','#a9d2f7','#ffffff','#4b8fd0','#1f6fc0','#aacdf0'),cinza=('#f0e6cf','#e2d6b9','#d2c4a2','#f7efdc','#b3a483','#94866a','#cfc1a0'))
CORES['madeira']=('#a9632c','#8a4b1c','#733c14','#c98a4b','#5f3010','#4a240c','#6b3812');CORES['folha']=('#fffdf6','#fffdf6','#fffdf6','#ffffff','#e6d3a4','#a9803f','#fffdf6')
def peca(tipo,cor,w,h,esp=3,veio=True):
    global W, H; W, H = w, h; t = T();x0,y0,x1,y1=1,1,w-1,h-esp-2;c=(y0+y1)/2;c1,base,c3,luz,som,lado,ve=CORES[cor];yy,xx=np.mgrid[:h,:w]
    if tipo=='seta': m=poli([[(x0+3,y0),(x1-13,y0),(x1,c-.5),(x1,c+.5),(x1-13,y1),(x0+3,y1),(x0+3,y1-4),(x0,y1-6),(x0+3,c),(x0,y0+6),(x0+3,y0+4)]])
    else:
        m=(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1);m&=np.minimum(xx-x0,x1-1-xx)+np.minimum(yy-y0,y1-1-yy)>=4
    b=m.copy()
    for k in range(1,esp+1): b|=viz(m,-k,0)
    t.p(gordo(b),TINTA);t.p(b,hexa(lado));t.p(m,hexa(base))
    pt=(xx+yy)%2==0;t.p(m&((yy<y0+3)|((yy<y0+6)&pt)),hexa(c1));t.p(m&((yy>=y1-3)|((yy>=y1-6)&pt)),hexa(c3))
    if veio:
        for y,a,n in(((5,8,7),(10,12,6),(int(y1)-8,9,9),(int(y1)-4,7,5)) if tipo=='seta' else ((5,5,5),(int(y1)-5,6,4))):
            t.p(m&(yy==y)&(xx>=a)&(xx<a+n),hexa(ve));t.p(m&(yy==y+(1 if y<9 else 0))&(xx>=w-a-n-(6 if tipo=='seta' else 0))&(xx<w-a-(6 if tipo=='seta' else 0)),hexa(ve))
    t.p(m&~(viz(m,-1,0)&viz(m,0,-1)),hexa(luz));t.p(m&~viz(m,1,0),hexa(som))
    if tipo=='seta':
        for y in(y0+4,int(y1)-7): t.p((yy>=y)&(yy<y+2)&(xx>=6)&(xx<8),TINTA)
    return t.a
def moldura(M=48, C=13):
    """moldura de quadro em 9 fatias: madeira entalhada, friso dourado de 8 pontos e cantoneiras de 13; o meio fica vazio"""
    N = M + 2 * C; t = np.zeros((N, N, 4), np.uint8); yy, xx = np.mgrid[:N, :N]; k = np.minimum.reduce([yy, xx, N - 1 - yy, N - 1 - xx])
    luz = np.minimum(yy, xx) <= np.minimum(N - 1 - yy, N - 1 - xx)  # em cima e à esquerda bate a luz
    claro = ['#35180c', '#c98a4b', '#a9632c', '#8a4b1c', '#5f3010', '#fff3b8', '#fbba00', '#7a4410']; escuro = ['#35180c', '#8a4b1c', '#8a4b1c', '#733c14', '#4a240c', '#e08f0a', '#c9860c', '#5f3010']
    for i in range(8):
        for m, c in ((luz, claro), (~luz, escuro)): t[(k == i) & m] = (*hexa(c[i]), 255)
    ao = np.where((yy < 8) | (yy >= N - 8), xx, yy)  # posição ao longo do lado, para o veio da madeira
    t[(k == 3) & (ao % 12 < 5)] = (*hexa('#6b3812'), 255); t[(k == 2) & (ao % 16 > 11)] = (*hexa('#c98a4b'), 255)
    for y0 in (0, N - C):
        for x0 in (0, N - C):
            y, x = np.mgrid[:C, :C]; b = np.minimum.reduce([y, x, C - 1 - y, C - 1 - x]); d = abs(y - 6) + abs(x - 6); q = np.zeros((C, C, 4), np.uint8)
            for m, c in ((b >= 0, '#35180c'), (b >= 1, '#fbba00'), ((b == 1) & ((y == 1) | (x == 1)), '#fff3b8'), ((b == 1) & ((y == C - 2) | (x == C - 2)), '#b8650f'), (d <= 4, '#7a4410'), (d <= 3, '#e0432a'), ((d <= 3) & (y + x < 11), '#ff8a5c')): q[m] = (*hexa(c), 255)
            t[y0:y0 + C, x0:x0 + C] = q
    return t
def pecas():
    """nome da variável de CSS -> imagem; seta: ação principal; tab: placa larga; mini: placa pequena"""
    v = {'folha': peca('tab', 'folha', 28, 26, 1, False), 'tab-madeira': peca('tab', 'madeira', 36, 28), 'moldura': moldura()}
    for c in ('ouro', 'cinza'): v['seta-' + c] = peca('seta', c, 60, 33)
    for c in ('creme', 'certo', 'errado'): v['tab-' + c] = peca('tab', c, 36, 28)
    for c in ('creme', 'certo', 'errado', 'sel', 'ouro'): v['mini-' + c] = peca('tab', c, 20, 24, 3, False)
    return v


if __name__ == '__main__': Image.fromarray(letreiro(sys.argv[1])).save(Path(__file__).resolve().parent.parent / 'img/logo.png', optimize=True)
