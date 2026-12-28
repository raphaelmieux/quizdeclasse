// A arte do jogo: figuras isométricas da folha img/arte.png e ícones feitos de pontos.
import { SPRITES, CENAS, ILHAS } from './sprites.js';
import { SIMBOLOS } from './simbolos.js';
const COR = { K: '#35180c', b: '#c18010' };

// junta pontos vizinhos numa linha só e devolve um traçado por cor
function mapa(linhas, troca = {}, x0 = 0, y0 = 0) {
  const d = {};
  linhas.forEach((l, y) => {
    for (let x = 0; x < l.length;) {
      const c = l[x]; let n = 1;
      while (l[x + n] === c) n++;
      if (c !== '.') d[c] = (d[c] || '') + `M${x + x0} ${y + y0}h${n}v1h-${n}z`;
      x += n;
    }
  });
  return Object.entries(d).map(([c, p]) => `<path d="${p}" fill="${troca[c] || COR[c] || 'currentColor'}"/>`).join('');
}
const espelho = (linhas) => linhas.map((l) => l + [...l].reverse().join(''));

// ---------- figuras isométricas (img/arte.png, desenhada por tools/arte.py) ----------
const E = 2; // cada ponto da arte ocupa 2 pixels da tela
const figura = (nome, classe = '', estilo = '') => {
  const [x, y, l, a, , , n] = SPRITES[nome];
  if (n) { classe += ` a${n}`; estilo += `;--f:${-(x + l * n) * E}px`; } // os quadros ficam em fila na folha
  return `<i class="s ${classe}" style="width:${l * E}px;height:${a * E}px;background-position:${-x * E}px ${-y * E}px;${estilo}"></i>`;
};
// o vento vem da esquerda: cada planta balança um pouco depois da vizinha
const sopro = (x, y) => (((x + y / 2) / 240 % 2.4) - 5).toFixed(2);
// põe a figura com o pé em (x, y); quem está mais embaixo fica na frente
const em = (nome, x, y, classe = '', extra = '') => {
  const [, , , , px, py] = SPRITES[nome];
  return figura(nome, classe, `left:${x - px * E}px;top:${y - py * E}px;animation-delay:${sopro(x, y)}s;${extra}`);
};
const TAM = { p: 'p', m: 'm', g: 'g' };
export const tigre = (feliz = false, tam = 'p') => `<span class="tigre" aria-hidden="true">${figura(`tigre-${feliz ? 'feliz' : 'serio'}-${TAM[tam]}`)}</span>`;
const chama = (tam, x, y) => `<span class="fogo">${em(`chama-${tam}`, x, y)}${[0, 1, 2, 3, 4].map((q) => `<i class="grao fagulha" style="left:${x - 10 + (q * 7) % 20}px;top:${y - 30}px;animation-delay:${-q * .55}s"></i>`).join('')}</span>`;

// g: figuras grandes na lateral do caminho; m: miúdas espalhadas
export const PAISAGENS = {
  campo: { piso: 'terra', g: ['arvore', 'macieira', 'arbusto', 'barraca'], m: ['flores', 'flores-brancas', 'arbusto-branco', 'pedras'] },
  floresta: { piso: 'terra', g: ['pinheiro', 'pinheiro-claro', 'arvore', 'pinheiro'], m: ['cogumelos', 'toco', 'tronco', 'arbusto'] },
  deserto: { piso: 'areia', g: ['cacto', 'barraca-clara', 'cacto', 'pedras-areia'], m: ['pedras-areia', 'cacto'] },
  mar: { piso: 'tabua', g: ['barco', 'peixe', 'boia', 'peixe-rosa'], m: ['peixe', 'peixe-rosa', 'boia'] },
  montanha: { piso: 'pedra', g: ['pico', 'pinheiro-neve', 'pico', 'pinheiro-neve'], m: ['pedras-neve', 'pedras'] },
  praia: { piso: 'tabua', g: ['palmeira', 'guardasol', 'palmeira', 'castelo'], m: ['castelo', 'pedras-areia', 'arbusto-branco'] },
  noite: { piso: 'pedra', g: ['n-barraca', 'n-pinheiro', 'n-fogueira', 'n-arvore'], m: ['n-lampiao', 'n-toco'] },
  cidade: { piso: 'pedra', g: ['casa', 'cerejeira', 'casa-azul', 'poste', 'casa-verde', 'arvore'], m: ['arbusto', 'flores', 'poste'] },
  rio: { piso: 'tabua', g: ['caiaque', 'juncos', 'caiaque-verde', 'ninfeias'], m: ['ninfeias', 'juncos', 'peixe'] },
};

// ---------- o que se mexe em cada paisagem ----------
const VIDA = {
  campo: { capim: 'capim', brisa: 1, voa: ['borboleta-a', 'borboleta-c'] },
  floresta: { capim: 'capim-escuro', brisa: 1, cai: 'folha' },
  deserto: { brisa: 1 }, praia: { brisa: 1 }, mar: { onda: 1 }, rio: { onda: 1 },
  montanha: { cai: 'floco' },
  noite: { capim: 'capim-noite', cai: 'vagalume' },
  cidade: { capim: 'capim', voa: ['borboleta-b', 'borboleta-a'], cai: 'petala' },
};
const acaso = (n) => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5; return v - Math.floor(v); };
function vida(paisagem, cima, baixo, semente, caminho) {
  const v = VIDA[paisagem], alto = baixo - cima, sorte = (n) => acaso(semente * 97 + n);
  let h = '';
  const lugares = (cada, faz) => { for (let y = cima + 50, n = 0; y < baixo - 30; y += cada, n++) h += faz(n, y); };
  if (v.capim) lugares(34, (n, y) => {
    const yy = y + sorte(n) * 20, fundo = `z-index:${1000 + Math.round(yy)}`;
    const x = (n % 2 ? 10 : 262) + sorte(n + 50) * 88;
    return (Math.abs(x - caminho(yy)) > 50 ? em(v.capim, x, yy, '', fundo) : '') + em(v.capim, -40 - sorte(n + 90) * 420, yy, 'largo', fundo) + em(v.capim, 400 + sorte(n + 130) * 420, yy + 9, 'largo', fundo);
  });
  if (v.brisa) lugares(300, (n, y) => `<span class="sopro" style="left:${20 + sorte(n) * 120}px;top:${y + 60 + sorte(n + 9) * 120}px;animation-delay:${-sorte(n + 20) * 7}s">${figura('brisa', '', `animation-delay:${-sorte(n + 20) * 7}s`)}</span>`);
  if (v.voa) lugares(330, (n, y) => `<span class="voo" style="left:${40 + sorte(n) * 200}px;top:${y + 90}px;animation-delay:${-sorte(n + 7) * 12}s">${figura(v.voa[n % 2], '', 'animation-delay:0s')}</span>`);
  if (v.cai) lugares(alto > 900 ? 110 : 80, (n, y) => `<i class="grao ${v.cai}" style="left:${sorte(n) * 350}px;top:${y}px;animation-delay:${-sorte(n + 40) * 8}s"></i>`);
  return h;
}
const ceuVivo = (classe = '') => `<div class="aves ${classe}" aria-hidden="true">${[[0, 0], [-34, 18], [-30, -22]].map(([x, y], n) => figura('ave', '', `left:${x}px;top:${y}px;animation-delay:${-n * .17}s`)).join('')}</div>`;
// só anima o que está na tela, para poupar bateria
let olho;
export function animar(raiz) {
  olho?.disconnect();
  olho = new IntersectionObserver((es) => es.forEach((e) => e.target.parentNode.classList.toggle('vivo', e.isIntersecting)), { rootMargin: '80px' });
  raiz.querySelectorAll('.pedaco>.chao').forEach((e) => olho.observe(e));
}

// ---------- trilha: tudo encaixado em ladrilhos de 56 x 28 ----------
export const PASSO = 56, MEIO = 180;
const LADO = [0, 1, 0, -1];
export const colunaDe = (k) => LADO[((k % 4) + 4) % 4];
export const xDe = (k) => MEIO + 112 * colunaDe(k);
// trechos: [{ paisagem, inicio, passos }], contando os passos de baixo para cima; yDe(k) dá a altura na tela
export function mundo(trechos, total, altura, yDe) {
  let h = '';
  const topoTerra = yDe(total) - 84;
  const caminho = (y) => { const k = (yDe(0) - y) / PASSO, b = Math.floor(k); return xDe(b) + (xDe(b + 1) - xDe(b)) * (k - b); };
  trechos.forEach(({ paisagem, inicio, passos }, i) => {
    const p = PAISAGENS[paisagem], ultimo = i === trechos.length - 1;
    const baixo = i ? yDe(inicio) + 28 : altura, cima = ultimo ? topoTerra : yDe(inicio + passos) + 28;
    const fase = (((yDe(inicio) - 56 - cima) % 112) + 112) % 112;
    h += `<div class="pedaco"><i class="faixa chao chao-${paisagem}" style="top:${cima}px;height:${baixo - cima}px;background-position:50% ${fase}px">${VIDA[paisagem].onda ? `<b class="onda onda-${paisagem}"></b>` : ''}</i>${vida(paisagem, cima, baixo, i + 1, caminho)}`;
    if (i) h += `<i class="faixa borda borda-${paisagem}" style="top:${baixo}px"></i>`;
    if (ultimo) h += `<i class="faixa topo topo-${paisagem}" style="top:${cima - 14}px"></i>`;
    // caminho
    for (let k = i ? inicio : -5; k < inicio + passos; k++) {
      const d = colunaDe(k + 1) - colunaDe(k);
      for (let j = 0; j < 4; j++) { const y = yDe(k) - 14 * j; h += em(`chao-${p.piso}`, xDe(k) + 28 * d * j, y, 'piso', `z-index:${2 + Math.round(y / 14) % 900}`); }
    }
    // enfeites: o grande vai do lado oposto à curva
    for (let k = i ? inicio : -4, n = 0; k < inicio + passos; k++) {
      const c = colunaDe(k), y = yDe(k);
      if (c && k > inicio && (ultimo || k < inicio + passos - 1)) { h += em(p.g[n % p.g.length], MEIO - c * 132, y + 14, 'enfeite', `z-index:${1000 + Math.round(y)}`); n++; }
      else if (!c && (k + i) % 4 === 0) h += em(p.m[((k + i + 40) >> 2) % p.m.length], colunaDe(k + 1) > 0 ? 34 : 326, y - 26, 'enfeite', `z-index:${1000 + Math.round(y)}`);
      // só aparecem em telas largas
      for (const l of [-1, 1]) for (let q = 0; q < 3; q++) if ((k * 5 + q * 3 + l + 40) % 4 === 0) {
        const lista = (k + q) % 2 ? p.g : p.m, yy = y + 14 * ((k + q) % 3);
        h += em(lista[(k + q * 2 + 8) % lista.length], MEIO + l * (290 + q * 140 + (k % 3) * 28), yy, 'enfeite largo', `z-index:${1000 + Math.round(yy)}`);
      }
    }
    h += '</div>';
  });
  const y = topoTerra;
  h += em('bandeira', xDe(total), yDe(total), 'enfeite', `z-index:${1000 + Math.round(yDe(total))}`);
  h += em('nuvem0', 70, y - 60, 'nuvem') + em('nuvem1', 290, y - 110, 'nuvem') + em('nuvem0', 330, y - 30, 'nuvem') + em('nuvem1', -150, y - 90, 'nuvem') + em('nuvem0', 560, y - 80, 'nuvem');
  return `<div class="mundo" aria-hidden="true">${h}${ceuVivo()}</div>`;
}
// ---------- cenário das perguntas: o mesmo lugar onde a pedra aparece no mapa ----------
const CEU = { noite: 'ceu-noite' };
export function cenario(paisagem) {
  const p = PAISAGENS[paisagem], H = 128;
  const pos = (n, lado, x, y) => `<span class="pe" style="${lado}:${x}px;top:${y}">${em(n, 0, 0)}</span>`;
  const g = (i) => p.g[i % p.g.length], m = (i) => p.m[i % p.m.length];
  let h = `<i class="alto ${CEU[paisagem] || 'ceu-dia'}"></i><i class="faixa chao chao-${paisagem}">${VIDA[paisagem].onda ? `<b class="onda onda-${paisagem}"></b>` : ''}</i><i class="faixa topo-${paisagem}"></i>`;
  h += pos(g(0), 'left', 34, `${H + 26}px`) + pos(g(1), 'right', 70, `${H + 20}px`) + pos(m(0), 'left', 150, `${H + 14}px`);
  h += pos(g(2), 'left', 46, '58%') + pos(m(1), 'right', 60, '52%') + pos(m(2), 'left', 60, '96%') + pos(g(3), 'right', 64, '94%');
  for (let i = 0; i < 6; i++) h += `<span class="largo">${pos(i % 2 ? m(i) : g(i), 'left', 60 + (i * 53) % 190, `${28 + i * 13}%`)}${pos(i % 2 ? g(i + 1) : m(i + 1), 'right', 70 + (i * 71) % 190, `${24 + i * 13}%`)}</span>`;
  return `<div class="cenario" aria-hidden="true">${h}<div class="pedaco vivo">${vida(paisagem, H, 1000, 3, () => -999)}</div></div>`;
}
export const estouro = (n) => `<span class="estouro" aria-hidden="true">${Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, r = 70 + (i % 3) * 34; return `<i style="--x:${Math.round(Math.cos(a) * r * 1.5)}px;--y:${Math.round(Math.sin(a) * r * .8 - 30)}px;background:${['#fbba00', '#fff', '#c9102f', '#0a4da3', '#1c8a3c'][i % 5]}"></i>`; }).join('')}</span>`;

export const bloco = (cor, quadrado, grande) => {
  const nome = `bloco-${cor.slice(1).toLowerCase()}-${quadrado ? 'q' : 'r'}-${grande ? 'g' : 'p'}`, [, , , , px, py] = SPRITES[nome];
  return figura(nome, 'bloco', `margin:${-py * E}px 0 0 ${-px * E}px`);
};

// ---------- ícones 16 x 16 ----------
const I = {
  cheia: ['................', '.######..######.', '.######..######.', '.##..........##.', '.##..........##.', '.##..........##.', '.##..........##.', '................', '................', '.##..........##.', '.##..........##.', '.##..........##.', '.##..........##.', '.######..######.', '.######..######.', '................'],
  janela: ['................', '.....##..##.....', '.....##..##.....', '.....##..##.....', '.....##..##.....', '.######..######.', '.######..######.', '................', '................', '.######..######.', '.######..######.', '.....##..##.....', '.....##..##.....', '.....##..##.....', '.....##..##.....', '................'],
  som: ['................', '.......##.......', '......###...##..', '.....####....##.', '.....####.#...#.', '.########.##..##', '.########..#..##', '.########..#..##', '.########..#..##', '.########..#..##', '.########.##..##', '.....####.#...#.', '.....####....##.', '......###...##..', '.......##.......', '................'],
  mudo: ['................', '.......##.......', '......###.......', '.....####.......', '.....####.......', '.########.#...#.', '.########.##.##.', '.########..###..', '.########..###..', '.########.##.##.', '.########.#...#.', '.....####.......', '.....####.......', '......###.......', '.......##.......', '................'],
  estrela: espelho(['.......#', '.......#', '......##', '......##', '.....###', '########', '.#######', '..######', '...#####', '...#####', '..######', '..######', '..####..', '.###....', '.##.....', '........']),
  check: ['................', '................', '.............##.', '............####', '...........####.', '..........####..', '.........####...', '.##.....####....', '####...####.....', '.####.####......', '..#######.......', '...#####........', '....###.........', '.....#..........', '................', '................'],
  cadeado: espelho(['........', '.....###', '....####', '...###..', '...##...', '...##...', '..######', '..######', '..######', '..#####.', '..#####.', '..######', '..######', '..######', '........', '........']),
  relogio: ['.....######.....', '...##########...', '..###......###..', '.###...##...###.', '.##....##....##.', '##.....##.....##', '##.....##.....##', '##.....##.....##', '##.....####...##', '##.....####...##', '##............##', '.##..........##.', '.###........###.', '..###......###..', '...##########...', '.....######.....'],
  girar: ['.............##.', '....######...##.', '..##########.##.', '..###....######.', '.###......#####.', '.##.....#######.', '.##.....#######.', '.##.............', '.##.............', '.##..........##.', '.##..........##.', '.###........###.', '..###......###..', '..############..', '....########....', '................'],
  fogo: ['.......##.......', '.......##.......', '......####......', '......#####.....', '.....######.....', '....########.#..', '..#.########.##.', '.##.###########.', '.######..######.', '.#####...######.', '.#####....#####.', '.####......####.', '.####......####.', '..####....####..', '...##########...', '.....######.....'],
  trilha: ['...........###..', '..........#####.', '..........#####.', '..........#####.', '...........###..', '....#######.#...', '...########.....', '..##............', '..##............', '...########.....', '....########....', '...........##...', '.###.......##...', '#####.#######...', '#####.######....', '.###............'],
  engrenagem: espelho(['......##', '......##', '..#..###', '.#######', '..######', '..####..', '.####...', '####....']).flatMap((l, i, a) => [l]),
  escudo: espelho(['........', '.#######', '.#######', '.#######', '.#######', '.#######', '.#######', '.#######', '..######', '..######', '...#####', '....####', '.....###', '......##', '.......#', '........']),
  folha: ['.............##.', '..........#####.', '.......########.', '.....#########..', '....######.###..', '...######.####..', '..######.#####..', '..#####.#####...', '.#####.######...', '.####.######....', '.###.######.....', '.##.######......', '...#####........', '.##.............', '##..............', '................'],
  onda: ['................', '................', '...####...####..', '..######.######.', '.##...###...###.', '##.....##....##.', '................', '................', '...####...####..', '..######.######.', '.##...###...###.', '##.....##....##.', '................', '................', '................', '................'],
  livro: espelho(['........', '........', '.#####..', '#######.', '#######.', '##...##.', '#######.', '##...##.', '#######.', '##...##.', '#######.', '#######.', '..#####.', '.....###', '........', '........']),
  coracao: espelho(['........', '...###..', '..#####.', '.#######', '.#######', '.#######', '.#######', '.#######', '..######', '...#####', '....####', '.....###', '......##', '.......#', '........', '........']),
  sol: espelho(['.......#', '.......#', '..#.....', '..##....', '...#.###', '....####', '...#####', '##.#####', '##.#####', '...#####', '....####', '...#.###', '..##....', '..#.....', '.......#', '.......#']),
  pata: espelho(['........', '....##..', '....###.', '....###.', '##...##.', '###.....', '###...##', '.##..###', '....####', '...#####', '...#####', '...#####', '...#####', '....###.', '........', '........']),
  barraca: espelho(['........', '......#.', '.......#', '......##', '......##', '.....###', '.....###', '....###.', '....###.', '...###..', '...###..', '..####..', '..###...', '.####...', '########', '........']),
  vaso: espelho(['........', '....####', '....####', '.....###', '.....###', '....####', '...#####', '..######', '..######', '..######', '..######', '..######', '...#####', '....####', '....####', '........']),
  caiaque: ['................', '..##............', '..###...........', '...###..........', '.....##.........', '......##........', '.......##.......', '#.......##.....#', '###......##..###', '##########.#####', '.##############.', '..############..', '....########....', '................', '................', '................'],
  coroa: espelho(['........', '........', '.......#', '.......#', '#.....##', '##....##', '###..###', '########', '########', '########', '########', '........', '########', '########', '........', '........']),
  bussola: ['.....######.....', '...##########...', '..###......###..', '.###........###.', '.##.......##.##.', '##......####..##', '##.....#####..##', '##....##.###..##', '##..###.##....##', '##..#####.....##', '##..####......##', '.##.##.......##.', '.###........###.', '..###......###..', '...##########...', '.....######.....'],
  bandeira: ['.##.............', '.##.###.........', '.##.#######.....', '.##.##########..', '.##.##########..', '.##.##########..', '.##.##########..', '.##.##########..', '.##....#######..', '.##.......####..', '.##.............', '.##.............', '.##.............', '.##.............', '.##.............', '................'],
  flor: espelho(['........', '.....###', '....####', '....####', '..#.####', '.#######', '.######.', '.#####..', '.#####..', '.######.', '.#######', '..#.####', '....####', '....####', '.....###', '........']),
};
I.engrenagem = [...I.engrenagem, ...[...I.engrenagem].reverse()];
export const icone = (n, t = 32) => `<svg class="ic" viewBox="0 0 16 16" width="${t}" height="${t}" shape-rendering="crispEdges" aria-hidden="true">${mapa(I[n])}</svg>`;

// ---------- distintivos ----------
const ESCUDO = Array.from({ length: 26 }, (_, y) => (y < 15 ? 12 : Math.max(2, 12 - Math.ceil((y - 14) * .95))));
const faixa = (folga, cor) => `<path d="${ESCUDO.slice(folga, 26 - folga).map((m, i) => { const w = m - folga; return w > 0 ? `M${14 - w} ${i + folga + 1}h${w * 2}v1h-${w * 2}z` : ''; }).join('')}" fill="${cor}"/>`;
const CORES_D = [['#0a4da3', '#3b78c8'], ['#1c8a3c', '#4bb268'], ['#c9102f', '#e8506a'], ['#0f8f9c', '#45b9c4'], ['#6b3fa0', '#9468c6'], ['#d8572a', '#f08558']];
export function distintivo(nomeIcone, i, ganho = true) {
  const [c, claro] = CORES_D[i % CORES_D.length];
  const tracejado = ESCUDO.map((m, y) => (y % 4 < 2 ? `M${14 - m} ${y + 1}h1v1h-1zM${13 + m} ${y + 1}h1v1h-1z` : '')).join('') + 'M4 1h2v1h-2zM8 1h2v1h-2zM12 1h2v1h-2zM16 1h2v1h-2zM20 1h2v1h-2z';
  return `<svg class="distintivo${ganho ? '' : ' vazio'}" viewBox="0 0 28 28" shape-rendering="crispEdges" aria-hidden="true">${ganho
    ? `${faixa(0, COR.K)}${faixa(1, '#fff')}${faixa(2, c)}<path d="M4 3h20v1h-19v9h-1z" fill="${claro}"/>` : `<path d="${tracejado}" fill="${COR.K}" opacity=".6"/>`}
<g transform="translate(6 4)" color="${ganho ? '#fff' : COR.K}" ${ganho ? '' : 'opacity=".4"'}>${mapa(I[nomeIcone])}</g></svg>`;
}

// ---------- símbolos das trilhas ----------
const clarear = (cor) => `#${[1, 3, 5].map((i) => { const v = parseInt(cor.slice(i, i + 2), 16); return Math.round(v + (255 - v) * .32).toString(16).padStart(2, '0'); }).join('')}`;
export const linhasDo = (classe, tam) => SIMBOLOS[tam + (classe.avancada ? 'a' : '')];
export const coresDo = (classe) => ({ K: COR.K, c: classe.cor, l: clarear(classe.cor), s: classe.sombra, o: '#fbba00', e: COR.b, h: '#ffe07a' });
export function simbolo(classe, tam = 'p') {
  const m = linhasDo(classe, tam), l = m[0].length;
  return `<svg class="simbolo" viewBox="0 0 ${l} ${m.length}" width="${l * E}" height="${m.length * E}" shape-rendering="crispEdges" aria-hidden="true">${mapa(m, coresDo(classe))}</svg>`;
}

// garras do tigre nas bordas da tela
const GARRA = ['KKKKKK....', 'KKKKKKKK..', 'KKKKKKKKKK', 'KKKKKKKK..', 'KKKKKK....'], MIUDA = ['bbbb..', 'bbbbbb', 'bbbb..'];
const lado = (l) => [[8, GARRA], [20, MIUDA], [31, GARRA], [50, MIUDA], [64, GARRA], [82, MIUDA], [92, GARRA]].map(([y, m]) => `<svg class="garra ${l}" style="top:${y}%" viewBox="0 0 ${m[0].length} ${m.length}" width="${m[0].length * 4}" shape-rendering="crispEdges">${mapa(m)}</svg>`).join('');
export const listras = `<div class="listras" aria-hidden="true">${lado('esq')}${lado('dir')}</div>`;

// ---------- cenas grandes: um pedaço de acampamento, como um quarto isométrico ----------
const palco = (nome, fogo) => {
  const [l, a, x, y] = CENAS[nome];
  return `<div class="palco" aria-hidden="true"><div style="width:${l * E}px;height:${a * E}px;background-image:url(img/${nome}.png);--f:${-l * 4 * E}px">${fogo ? chama(fogo, x * E, y * E) : ''}</div></div>`;
};
export const cenaFogueira = (dias, acesa) => `<div class="cena-fogueira">${em('lua', 60, 70)}${palco(dias || acesa ? 'fogueira-acesa' : 'fogueira-brasa', dias || acesa ? (dias > 13 ? 'g' : dias > 4 ? 'm' : 'p') : '')}</div>`;
// a entrada: no celular, um mapa com ilhas; nas telas largas, as mesmas ilhas no mar. x e y são o centro de cada uma
const LARG_ILHAS = Object.values(ILHAS).reduce((s, [, l]) => s + l, 0);
const ilha = (nome, x, y, n = 0) => { const [ix, l, a] = ILHAS[nome]; return `<i class="ilha" style="width:${l * E}px;height:${a * E}px;left:${x - l}px;top:${y - a}px;background-position:${-ix * E}px 0;background-size:${LARG_ILHAS * E}px auto;animation-delay:${-n * 1.3}s"></i>`; };
const noLugar = (html, x, y) => `<span class="lugar" style="left:${x}px;top:${y}px">${html}</span>`;
const traco = (d) => `<path d="${d}"/>`;
export const mapaEntrada = `<div class="papel" aria-hidden="true"><div class="ilhas"><svg width="2" height="2">${traco('M-66 298Q-92 306-104 326')}${traco('M66 298Q92 302 100 314')}</svg>${ilha('floresta-p', -112, 98, 0)}${ilha('montanha-p', 112, 84, 1)}${noLugar(palco('capa', 'p'), 0, 234)}${ilha('deserto-p', -112, 372, 2)}${ilha('rio-p', 108, 352, 3)}</div></div>`;
export const marEntrada = `<div class="cenario mar" aria-hidden="true"><i class="alto ceu-dia"></i>${em('nuvem0', 90, 70, 'nuvem')}${em('nuvem1', 620, 96, 'nuvem')}<i class="faixa chao chao-mar"><b class="onda onda-mar"></b></i><div class="arquipelago"><div>${ilha('montanha-g', 0, -212, 0)}${ilha('floresta-g', -226, -106, 1)}${ilha('campo-g', 226, -106, 2)}${noLugar(palco('inicio', 'p'), 0, 16)}${ilha('deserto-g', -226, 150, 3)}${ilha('rio-g', 226, 150, 4)}${[['boia', -287, -215], ['peixe', 341, -169], ['barco', 14, 292], ['boia', 369, 315], ['peixe-rosa', -383, 77], ['peixe', -330, 331]].map(([n, x, y]) => em(n, x, y)).join('')}</div></div></div>`;
