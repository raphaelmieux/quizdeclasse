// A arte do jogo: figuras isométricas da folha img/arte.png e ícones feitos de pontos.
import { SPRITES, CENAS } from './sprites.js';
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
  const [x, y, l, a] = SPRITES[nome];
  return `<i class="s ${classe}" style="width:${l * E}px;height:${a * E}px;background-position:${-x * E}px ${-y * E}px;${estilo}"></i>`;
};
// põe a figura com o pé em (x, y); quem está mais embaixo fica na frente
const em = (nome, x, y, classe = '', extra = '') => {
  const [, , , , px, py] = SPRITES[nome];
  return figura(nome, classe, `left:${x - px * E}px;top:${y - py * E}px;${extra}`);
};
const TAM = { p: 'p', m: 'm', g: 'g' };
export const tigre = (feliz = false, tam = 'p') => `<span class="tigre" aria-hidden="true">${figura(`tigre-${feliz ? 'feliz' : 'serio'}-${TAM[tam]}`)}</span>`;
const chama = (tam, x, y, z = '') => `<span class="fogo" style="${z}">${[0, 1, 2].map((q) => em(`chama-${tam}-${q}`, x, y, `q${q}`)).join('')}</span>`;

// g: figuras grandes na lateral do caminho; m: miúdas espalhadas
const PAISAGENS = {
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

// ---------- trilha: tudo encaixado em ladrilhos de 56 x 28 ----------
export const PASSO = 56, MEIO = 180;
const LADO = [0, 1, 0, -1];
export const colunaDe = (k) => LADO[((k % 4) + 4) % 4];
export const xDe = (k) => MEIO + 112 * colunaDe(k);
// trechos: [{ paisagem, inicio, passos }], contando os passos de baixo para cima; yDe(k) dá a altura na tela
export function mundo(trechos, total, altura, yDe) {
  let h = '';
  const topoTerra = yDe(total) - 84;
  trechos.forEach(({ paisagem, inicio, passos }, i) => {
    const p = PAISAGENS[paisagem], ultimo = i === trechos.length - 1;
    const baixo = i ? yDe(inicio) + 28 : altura, cima = ultimo ? topoTerra : yDe(inicio + passos) + 28;
    const fase = (((yDe(inicio) - 56 - cima) % 112) + 112) % 112;
    h += `<i class="faixa chao-${paisagem}" style="top:${cima}px;height:${baixo - cima}px;background-position:50% ${fase}px"></i>`;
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
  });
  const y = topoTerra;
  h += em('bandeira', xDe(total), yDe(total), 'enfeite', `z-index:${1000 + Math.round(yDe(total))}`);
  h += em('nuvem0', 70, y - 60, 'nuvem') + em('nuvem1', 290, y - 110, 'nuvem') + em('nuvem0', 330, y - 30, 'nuvem') + em('nuvem1', -150, y - 90, 'nuvem') + em('nuvem0', 560, y - 80, 'nuvem');
  return `<div class="mundo" aria-hidden="true">${h}</div>`;
}
export const bloco = (cor, quadrado, grande) => {
  const nome = `bloco-${cor.slice(1).toLowerCase()}-${quadrado ? 'q' : 'r'}-${grande ? 'g' : 'p'}`, [, , , , px, py] = SPRITES[nome];
  return figura(nome, 'bloco', `margin:${-py * E}px 0 0 ${-px * E}px`);
};

// ---------- ícones 16 x 16 ----------
const I = {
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

// garras do tigre nas bordas da tela
const GARRA = ['KKKKKK....', 'KKKKKKKK..', 'KKKKKKKKKK', 'KKKKKKKK..', 'KKKKKK....'], MIUDA = ['bbbb..', 'bbbbbb', 'bbbb..'];
const lado = (l) => [[8, GARRA], [20, MIUDA], [31, GARRA], [50, MIUDA], [64, GARRA], [82, MIUDA], [92, GARRA]].map(([y, m]) => `<svg class="garra ${l}" style="top:${y}%" viewBox="0 0 ${m[0].length} ${m.length}" width="${m[0].length * 4}" shape-rendering="crispEdges">${mapa(m)}</svg>`).join('');
export const listras = `<div class="listras" aria-hidden="true">${lado('esq')}${lado('dir')}</div>`;

// ---------- cenas grandes: um pedaço de acampamento, como um quarto isométrico ----------
const palco = (nome, fogo) => {
  const [l, a, x, y] = CENAS[nome];
  return `<div class="palco" aria-hidden="true"><div style="width:${l * E}px;height:${a * E}px;background-image:url(img/${nome}.png)">${fogo ? chama(fogo, x * E, y * E) : ''}</div></div>`;
};
export const cenaFogueira = (dias, acesa) => `<div class="cena-fogueira">${em('lua', 60, 70)}${palco(dias || acesa ? 'fogueira-acesa' : 'fogueira-brasa', dias || acesa ? (dias > 13 ? 'g' : dias > 4 ? 'm' : 'p') : '')}</div>`;
export const cenaCapa = `<div class="cena-capa">${em('nuvem0', 40, 60, 'nuvem')}${em('nuvem1', 320, 40, 'nuvem')}${palco('inicio', 'p')}</div>`;
