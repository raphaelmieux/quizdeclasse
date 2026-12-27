// Toda a arte do jogo em 8-bit: cada desenho é um mapa de pontos, uma letra por cor.
const COR = { K: '#35180c', o: '#fbba00', b: '#c18010', w: '#ffffff', n: '#000000', r: '#7d1d1d',
  t: '#7a4218', v: '#1f6b2b', V: '#2f8a3a', l: '#ff7a3c', L: '#d9531b', f: '#ff6a1f', y: '#ffd34a', c: '#54707f', p: '#2f9a48', q: '#8a5a20', z: '#ffe3b0', Z: '#7a2f1a', a: '#cfe4ff', m: '#ff8fb0', i: '#3db4ff', g: '#fff3d6', G: '#dcc391' };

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
// desenha com o pé do mapa em (x, y), cada ponto com e unidades
const por = (x, y, e, linhas, troca) => `<g transform="translate(${x - Math.round(linhas[0].length / 2) * e} ${y - linhas.length * e}) scale(${e})">${mapa(linhas, troca)}</g>`;

// ---------- tigre ----------
const CABECA = ['..KKK.........', '.KoooK.KKKKKKK', 'KowwooKooKooKK', 'KowwooooKKooKK', 'KoooooooooooKK', '.Koooooooooooo'];
const SERIO = ['KKKoooKKKooooo', 'KooooKwnnKoooo', 'KKKooKwnnKoooo', 'KoooooKKKowwww', 'KKKoooooowwKKK', 'KboooooowwwwKK', '.KbooowwwKwwwK', '.KbbooowwwKKKw', '..Kbbbbwwwwwww'];
const FELIZ = ['KKKoooKKKooooo', 'KooooKKoKKoooo', 'KKKooKoooKoooo', 'Kooooooooowwww', 'KKKoooooowwKKK', 'KboooooowwwwKK', '.KbooowwwKKKKK', '.KbbooowwwKrrr', '..KbbbbwwwwKKK'];
const CORPO = ['...KKbbbbbbbbb', '.....KKKKKKKKK', '....KbKooooooo', '...KbbbKKooooo', '...KbbbbbbKoww', '...KbbbbbbKooK', '...KobbbbKooKb', '...KoobbbKKKbb', '...KoobbbbbbbK', '...KKKbbbbbbKK', '....KooooooKKK', '....KooooooK..', '....KKKKKKKK..'];
const RABO = ['.....KKK', '.....KooK', '......KooK', '......KbbK', '......KooK', '.....KooK.', '...KKbbK..', 'KKKoooK...', 'oooooK....', 'KKKKK.....'];
const BRACO = ['.KKK......', 'KoooK.....', 'KoooK.....', 'KooooK....', '.KoooKKK..', '.KooooooK.', '..KKoooooK', '....KKKoo.', '.......KK.'];
const TS = espelho([...CABECA, ...SERIO, ...CORPO]), TF = espelho([...CABECA, ...FELIZ, ...CORPO]);
const T = (feliz) => mapa(RABO, {}, 24, 15) + mapa(feliz ? TF : TS)
  + (feliz ? mapa(BRACO, {}, -4, 12) + mapa(BRACO.map((l) => [...l].reverse().join('')), {}, 22, 12) : '');
export const tigre = (feliz = false) => `<svg class="tigre" viewBox="-6 0 40 28" shape-rendering="crispEdges" aria-hidden="true">${T(feliz)}</svg>`;

// ---------- enfeites da trilha ----------
const PINHEIRO = espelho(['......v', '.....vv', '.....vV', '....vvV', '...vvvV', '....vvV', '...vvVV', '..vvvvV', '.vvvvVV', '...vvvV', '..vvvVV', '.vvvvvV', 'vvvvvVV', '......t', '......t']).map((l) => l.slice(0, 6) + l.slice(7));
const D = {
  barraca: ['.......lL.......', '......llLL......', '......llLL......', '.....lllLLL.....', '.....lKKLLL.....', '....llKKLLLL....', '....llKKLLLL....', '...llKKKKLLLL...', '...llKKKKLLLL...', '..lllKKKKLLLLL..', '..llKKKKKKLLLL..', '.lllKKKKKKLLLLL.'],
  cacto: ['.....pp.....', '....pppp....', '....pVpp..p.', '.p..pVpp.pp.', 'pp..pVpp.pp.', 'pp..pVpp.pp.', 'pp..pVpppp..', 'ppp.pVppp...', '.ppppVpp....', '..pppVpp....', '....pVpp....', '....pVpp....', '....pVpp....'],
  peixe: ['....llll....', 'l..llllll...', 'll.lllwnll..', 'llllllwnlll.', 'll.lllllll..', 'l..lLLLll...', '....LLLL....'],
  onda: ['..www......www..', '.w...w....w...w.', 'w.....wwww.....w'],
  pico: ['.........ww.........', '........wwww........', '.......wwwwww.......', '.......wwwwww.......', '......cwwcwwww......', '.....cccwccwwcc.....', '.....cccccccccc.....', '....cccccccccccc....', '...cccccccccccccc...', '..cccccccccccccccc..', '..cccccccccccccccc..', '.cccccccccccccccccc.', 'cccccccccccccccccccc'],
  palmeira: ['....ppp..ppp....', '..ppppppppppp...', '.ppp..pppp.ppp..', '.pp..ppppppp.pp.', 'pp..ppp.qqppp.p.', 'p..ppp..qq.pp...', '...pp..qq...p...', '...p...qq...p...', '......qq........', '......qq........', '......qq........', '......qq........', '......qq........', '......qqq.......'],
  casa: ['......ZZ......', '.....ZZZZ.....', '....ZZzzZZ....', '...ZZzzzzZZ...', '..ZZzzzzzzZZ..', '.ZZzzzzzzzzZZ.', '..zzzzzzzzzz..', '..zaazttzaaz..', '..zaazttzaaz..', '..zzzzttzzzz..', '..zzzzttzzzz..'],
  caiaque: ['...tt...........', '....tt..........', '......tt........', '.......tt.......', 'l........tt....l', 'lll......ttlllll', '.llllllllllttll.', '..LLLLLLLLLLLL..'],
  flor: ['.mm.mm.', 'mmmymmm', '.myyym.', 'mmmymmm', '.mm.mm.', '...V...', '.V.V...', '..VV...'],
  fogo: ['......ff......', '......ff......', '.....ffff.....', '.....fffff....', '....fffffff...', '...fffyffff...', '..ffffyyffff..', '..fffyyyffff..', '..ffyyyyyfff..', '..ffyywyyyff..', '..ffyywwyyff..', '...fyywwyyf...'],
  lenha: ['ttt........ttt', '.ttttt..ttttt.', '...tttttttt...', '.ttttt..ttttt.', 'ttt........ttt'],
  estrelas: ['...........w....', '..w.............', '...............w', '.........w......', '.......wwwww....', '.........w......', '..........w.....', '.w..............'],
};
export const chama = (x, y, e) => `<g class="fogo">${por(x, y - 2 * e, e, D.fogo)}</g>${por(x, y, e, D.lenha)}`;
const BRANCA = { m: '#ffffff' }, AREIA = { l: COR.g, L: COR.G }, PRETO = { l: '#2a2019', L: '#000000' }, AZUL = { z: COR.a, a: COR.z };
const e4 = (n, troca) => (x, y) => por(x, y, 4, D[n], troca);
const pinheiro = (e = 4, troca) => (x, y) => por(x, y, e, PINHEIRO, troca);

const PAISAGENS = {
  campo: { a: '#7ccf57', b: '#5fb944', d: [e4('flor', BRANCA), pinheiro(), e4('flor')] },
  floresta: { a: '#3fa23c', b: '#328a34', d: [pinheiro(5), pinheiro()] },
  deserto: { a: '#f0c36a', b: '#dda848', d: [e4('cacto'), e4('barraca', AREIA)] },
  mar: { a: '#2f9fe0', b: '#1f84c4', d: [e4('onda'), e4('peixe', { l: '#ffb02e', L: '#e08a10' }), e4('peixe')] },
  montanha: { a: '#8ba6b8', b: '#6f8c9f', d: [e4('pico'), pinheiro(4, { v: '#1f5a38', V: '#2d6b45' })] },
  praia: { a: '#f7dc93', b: '#e8c56c', d: [e4('palmeira'), e4('onda', { w: COR.i })] },
  noite: { a: '#33308a', b: '#262370', d: [e4('barraca'), (x, y) => chama(x, y, 4), e4('estrelas')] },
  cidade: { a: '#a9d8a0', b: '#86c07d', d: [e4('casa'), e4('casa', AZUL), pinheiro()] },
  rio: { a: '#49b6b0', b: '#349a95', d: [e4('caiaque'), e4('onda'), e4('caiaque', PRETO)] },
};
export const corPaisagem = (p) => PAISAGENS[p].a;

// linha do horizonte em degraus de 8
const degrau = (v, n = 8) => Math.round(v / n) * n;
function morro(base, fundo, fase = 0) {
  let d = `M-1400 ${fundo}V${base}`, antes = null;
  for (let x = -1400; x < 1760; x += 16) {
    const y = degrau(base + Math.sin(x / 90 + fase) * 9 + Math.sin(x / 37 + fase * 2) * 5);
    if (y !== antes) d += `H${x}V${y}`;
    antes = y;
  }
  return `${d}H1760V${fundo}z`;
}

// Um trecho da trilha: largura fixa de 360, o caminho passa pelos pontos recebidos.
export function cenario(paisagem, altura, pontos, primeiro) {
  const p = PAISAGENS[paisagem], fundo = altura + (primeiro ? 400 : 50);
  const seq = [[180, altura + 8], [180, altura - 36], ...pontos, [180, -32]];
  let borda = '', chao = '', marcas = '', i = 1;
  for (let y = degrau(altura + 8); y > -40; y -= 8) {
    while (i < seq.length - 1 && y < seq[i][1]) i++;
    const [x0, y0] = seq[i - 1], [x1, y1] = seq[i], t = Math.min(1, Math.max(0, (y0 - y) / (y0 - y1)));
    const x = degrau(x0 + (x1 - x0) * t * t * (3 - 2 * t));
    borda += `M${x - 24} ${y}h48v8h-48z`;
    chao += `M${x - 16} ${y}h32v8h-32z`;
    if (y % 24 === 0) marcas += `M${x - 4} ${y}h8v8h-8z`;
  }
  let mato = '';
  for (let k = 0; k < altura / 7; k++) mato += `M${degrau(-520 + (k * 389) % 1400)} ${degrau(24 + (k * 173) % (altura - 24))}h${k % 3 ? 8 : 16}v4h-8v4h-8z`;
  const enfeites = pontos.map(([x, y], k) => p.d[k % p.d.length](x > 180 ? 52 + (k * 36) % 40 : 308 - (k * 36) % 40, degrau(y + 24))).join('');
  return `<svg class="cena" viewBox="0 0 360 ${altura}" shape-rendering="crispEdges" aria-hidden="true"><path d="${morro(-8, fundo)}" fill="${p.a}"/><path d="${mato}" fill="${p.b}"/>
<path d="${borda}" fill="#d9ae5f"/><path d="${chao}" fill="#f3d79a"/><path d="${marcas}" fill="#fff"/>${enfeites}</svg>`;
}

const NUVEM = ['......wwww......', '....wwwwwwww....', '..wwwwwwwwwwww..', '.wwwwwwwwwwwwww.', 'wwwwwwwwwwwwwwww', '.aaaaaaaaaaaaaa.'];
const SOL = espelho(['....yy', '..yyyy', '.yyyyy', '.yyyyy', 'yyyyyy', 'yyyyyy', 'yyyyyy', 'yyyyyy', '.yyyyy', '.yyyyy', '..yyyy', '....yy']);
const MASTRO = ['KK..........', 'KKKKKKK.....', 'KKooooKKKK..', 'KKoooooooKKK', 'KKooooooooK.', 'KKoooooooKKK', 'KKooooKKKK..', 'KKKKKKK.....', ...Array(13).fill('KK..........')];
export const nuvens = `<svg class="cena" viewBox="0 0 360 250" shape-rendering="crispEdges" aria-hidden="true">${por(292, 128, 6, SOL)}${por(76, 168, 7, NUVEM)}${por(244, 200, 5, NUVEM)}${por(202, 264, 4, MASTRO)}</svg>`;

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

// ---------- cenas grandes ----------
export function cenaFogueira(dias, acesa) {
  const e = Math.min(4 + Math.floor(dias / 3), 8), viva = acesa || dias;
  const ceu = ['#140f45', '#1c1452', '#261a62', '#322274', '#432b88', '#5b3595', '#7d4398', '#a45292', '#c95f8c'];
  const halo = (r, o) => { let d = ''; for (let y = -r; y < r; y += 8) { const w = degrau(Math.sqrt(r * r - (y + 4) ** 2)); d += `M${180 - w} ${296 + y}h${w * 2}v8h-${w * 2}z`; } return `<path d="${d}" fill="#ffb347" opacity="${o}"/>`; };
  const noite = { v: '#241656', V: '#2b1b63', t: '#1a1042' };
  return `<svg class="cena-fogueira" viewBox="0 0 360 360" preserveAspectRatio="xMidYMax meet" shape-rendering="crispEdges" aria-hidden="true">${ceu.map((c, i) => `<path d="M-1400 ${i * 32 - (i ? 0 : 400)}h3160v${i ? 32 : 432}h-3160z" fill="${c}"/>`).join('')}
<path d="${Array.from({ length: 150 }, (_, i) => { const t = i % 5 ? 2 : 4; return `M${-700 + i * 67 % 1760} ${i * 41 % 200}h${t}v${t}h-${t}z`; }).join('')}" fill="#fff"/>
${por(66, 84, 4, SOL, { y: '#fff3c4' })}${por(78, 76, 4, SOL.slice(1, 11), { y: ceu[1] })}
<path d="${morro(240, 360)}" fill="#33206f"/>${por(28, 288, 7, PINHEIRO, noite)}${por(332, 284, 8, PINHEIRO, noite)}<path d="${morro(296, 360, 2)}" fill="#1a1042"/>
${viva ? halo(56 + e * 8, .18) + halo(32 + e * 6, .28) : ''}${por(72, 328, 5, D.barraca)}<g transform="translate(238 252) scale(3)">${T(dias > 0)}</g>${viva ? chama(180, 336, e) : `${por(180, 336, 4, D.lenha)}<path d="M168 320h8v4h-8zM180 316h8v8h-8zM192 320h4v4h-4z" fill="#ff6a1f"/>`}</svg>`;
}

// a tela de início: acampamento de dia, com o tigre no alto do morro
export const cenaCapa = `<svg class="cena-capa" viewBox="0 0 360 300" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true"><g class="ceu">${por(284, 84, 5, SOL)}${por(64, 78, 5, NUVEM)}${por(232, 34, 3, NUVEM)}</g>
<path d="${morro(176, 304, 1)}" fill="#5fb944"/>${por(26, 200, 6, PINHEIRO)}${por(330, 200, 6, PINHEIRO)}<path d="${morro(224, 304, 3)}" fill="#7ccf57"/>
${por(70, 252, 5, D.barraca)}${chama(284, 280, 3)}<g transform="translate(108 122) scale(4.5)">${T(true)}</g>${por(30, 288, 4, D.flor)}${por(330, 290, 4, D.flor, BRANCA)}</svg>`;

// símbolo do app: o rosto do tigre
export const rosto = mapa(espelho([...CABECA, ...FELIZ, '...KKbbbbbbbbb', '.....KKKKKKKKK']));
