// Desenhos em SVG. O tigre usa as cinco cores do clube.
const T = (happy) => `<g stroke="#35180C" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
<path d="M176 205q38-12 30-52q-3-14 9-20" fill="none" stroke-width="20"/><path d="M176 205q38-12 30-52q-3-14 9-20" fill="none" stroke="#FBBA00" stroke-width="11"/>
<path d="M52 228q-4-66 58-70q62 4 58 70z" fill="#C18010"/>
${happy ? '<path d="M58 190Q18 170 22 128" fill="none" stroke-width="27"/><path d="M58 190Q18 170 22 128" fill="none" stroke="#FBBA00" stroke-width="17"/><path d="M162 190q40-20 36-62" fill="none" stroke-width="27"/><path d="M162 190q40-20 36-62" fill="none" stroke="#FBBA00" stroke-width="17"/>' : '<path d="M60 186q-14 18-8 40M160 186q14 18 8 40" fill="none"/>'}
<circle cx="50" cy="42" r="24" fill="#FBBA00"/><circle cx="170" cy="42" r="24" fill="#FBBA00"/><circle cx="51" cy="43" r="10" fill="#fff" stroke="none"/><circle cx="169" cy="43" r="10" fill="#fff" stroke="none"/>
<path d="M110 18c56 0 84 34 82 76c-2 44-38 68-82 68s-80-24-82-68c-2-42 26-76 82-76z" fill="#FBBA00"/>
<path d="M30 104c6 38 40 58 80 58s74-20 80-58c-14 30-44 42-80 42s-66-12-80-42z" fill="#C18010" stroke="none"/>
<path d="M104 21h12l-6 34zM80 25l11-3 2 25zM140 25l-11-3-2 25zM31 78l25 7-26 7zM189 78l-25 7 26 7zM34 108l23-3-17 16zM186 108l-23-3 17 16z" fill="#35180C" stroke="none"/>
<path d="M110 92c34 0 46 16 42 34c-4 16-22 26-42 26s-38-10-42-26c-4-18 8-34 42-34z" fill="#fff" stroke="none"/>
${happy ? '<path d="M62 84q14-18 27 0M131 84q14-18 27 0" fill="none" stroke-width="7"/>' : '<ellipse cx="76" cy="78" rx="14" ry="17" fill="#fff"/><ellipse cx="144" cy="78" rx="14" ry="17" fill="#fff"/><circle cx="79" cy="80" r="8" fill="#000" stroke="none"/><circle cx="141" cy="80" r="8" fill="#000" stroke="none"/><circle cx="82" cy="76" r="3" fill="#fff" stroke="none"/><circle cx="144" cy="76" r="3" fill="#fff" stroke="none"/>'}
<path d="M98 101h24l-12 13z" fill="#000"/>${happy ? '<path d="M88 121q22 7 44 0q-2 24-22 24t-22-24z" fill="#7d1d1d"/>' : '<path d="M110 114v8q-10 13-22 3M110 122q10 13 22 3" fill="none"/>'}
<path d="M64 160q46 24 92 0l-6 17-32 11 14 33-22-10-22 10 14-33-32-11z" fill="#FBBA00"/><circle cx="110" cy="185" r="8" fill="#fff"/></g>`;
export const tigre = (feliz = false) => `<svg class="tigre" viewBox="-8 0 240 230" aria-hidden="true">${T(feliz)}</svg>`;

const g = (x, y, s, d) => `<g transform="translate(${x} ${y}) scale(${s})">${d}</g>`;
const barraca = (x, y, s = 1, c = '#ff7a3c', d = '#d9531b') => g(x, y, s, `<path d="M-42 0L0-62 42 0z" fill="${c}"/><path d="M0-62L42 0h22L20-60z" fill="${d}"/><path d="M0-46L-16 0h32z" fill="#35180C"/>`);
const pinheiro = (x, y, s, c) => g(x, y, s, `<path d="M-5 0h10v22h-10z" fill="#7a4218"/><path d="M0-90L22-52H12L30-22H16L36 8H-36L-16-22H-30L-12-52H-22z" fill="${c}"/>`);
const flor = (x, y, c) => g(x, y, 1, `<path d="M0 0v14" stroke="#2b7a34" stroke-width="3"/><circle r="4.5" cx="-5" fill="${c}"/><circle r="4.5" cx="5" fill="${c}"/><circle r="4.5" cy="-5" fill="${c}"/><circle r="4.5" cy="5" fill="${c}"/><circle r="3.5" fill="#ffe05c"/>`);
const cacto = (x, y, s) => g(x, y, s, '<path d="M0 10v-62M0-14h-18v-20M0-24h18v-18" fill="none" stroke="#2f8a4e" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>');
const onda = (x, y, c = '#fff') => g(x, y, 1, `<path d="M-24 0q6-9 12 0t12 0 12 0 12 0" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity=".7"/>`);
const peixe = (x, y, c) => g(x, y, 1, `<path d="M-16 0q14-16 30 0q-16 16-30 0l-12-9v18z" fill="${c}"/><circle cx="6" cy="-3" r="2.4" fill="#fff"/>`);
const pico = (x, y, s, c) => g(x, y, s, `<path d="M-60 0L0-96 60 0z" fill="${c}"/><path d="M0-96l20 32-11 8-9-8-10 9-9-10z" fill="#fff"/>`);
const palmeira = (x, y, s) => g(x, y, s, '<path d="M0 8q-9-40 4-72" fill="none" stroke="#8a5a20" stroke-width="9" stroke-linecap="round"/><path d="M4-64q-28-22-42 4q20-10 42-4q-8-30 18-34q-12 14-18 34q30-20 42 6q-20-10-42-6q22 4 22 28q-8-18-22-28q-22 4-22 28q4-18 22-28" fill="#2f9a48"/>');
const casa = (x, y, s, c) => g(x, y, s, `<path d="M-26 0v-36L0-58 26-36V0z" fill="${c}"/><path d="M-32-34L0-62 32-34" fill="none" stroke="#7a2f1a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8 0v-20H8V0z" fill="#5a3418"/>`);
const estrela = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`;
const caiaque = (x, y, c) => g(x, y, 1, `<path d="M-36-3q36 20 72 0q-8 17-36 17t-36-17z" fill="${c}"/><path d="M-22-22L20 6" stroke="#7a4218" stroke-width="4" stroke-linecap="round"/>`);
export const chama = (x, y, s) => g(x, y, s, '<path d="M-30 6l60-14M-30-8L30 6" stroke="#7a4218" stroke-width="10" stroke-linecap="round"/><g class="fogo"><path d="M0-74c6 24 32 30 26 54c-3 14-14 20-26 20s-25-7-26-22c-1-16 14-20 26-52z" fill="#ff6a1f"/><path d="M2-42c3 12 15 17 12 29c-2 8-8 11-14 11s-13-4-13-12c0-9 11-14 15-28z" fill="#ffd34a"/></g>');
const brasa = (x, y, s) => g(x, y, s, '<path d="M-30 6l60-14M-30-8L30 6" stroke="#7a4218" stroke-width="10" stroke-linecap="round"/><circle r="7" cy="-3" fill="#ff6a1f"/><circle r="4" cx="-13" cy="1" fill="#ffb347"/><circle r="4" cx="12" cy="0" fill="#ffb347"/>');

const PAISAGENS = {
  campo: { a: '#7ccf57', b: '#5fb944', d: [(x, y) => flor(x, y, '#fff'), (x, y) => pinheiro(x, y, .6, '#2f8a3a'), (x, y) => flor(x, y, '#ff8fb0')] },
  floresta: { a: '#3fa23c', b: '#328a34', d: [(x, y) => pinheiro(x, y, .85, '#1f6b2b'), (x, y) => pinheiro(x, y, .65, '#27803a')] },
  deserto: { a: '#f0c36a', b: '#dda848', d: [(x, y) => cacto(x, y, .85), (x, y) => barraca(x, y, .7, '#fff3d6', '#dcc391')] },
  mar: { a: '#2f9fe0', b: '#1f84c4', d: [(x, y) => onda(x, y), (x, y) => peixe(x, y, '#ffb02e'), (x, y) => peixe(x, y, '#ff7a3c')] },
  montanha: { a: '#8ba6b8', b: '#6f8c9f', d: [(x, y) => pico(x, y, .62, '#54707f'), (x, y) => pinheiro(x, y, .6, '#2d6b45')] },
  praia: { a: '#f7dc93', b: '#e8c56c', d: [(x, y) => palmeira(x, y, .85), (x, y) => onda(x, y, '#3db4ff')] },
  noite: { a: '#33308a', b: '#262370', d: [(x, y) => barraca(x, y, .7), (x, y) => chama(x, y, .55), (x, y) => estrela(x, y, 3) + estrela(x + 20, y - 26, 2) + estrela(x - 16, y - 40, 2)] },
  cidade: { a: '#a9d8a0', b: '#86c07d', d: [(x, y) => casa(x, y, .85, '#ffe3b0'), (x, y) => casa(x, y, .7, '#cfe4ff'), (x, y) => pinheiro(x, y, .5, '#2f8a3a')] },
  rio: { a: '#49b6b0', b: '#349a95', d: [(x, y) => caiaque(x, y, '#ff7a1f'), (x, y) => onda(x, y), (x, y) => caiaque(x, y, '#2a2019')] },
};
export const corPaisagem = (p) => PAISAGENS[p].a;

// Um trecho da trilha: largura fixa de 360, o caminho passa pelos pontos recebidos.
export function cenario(paisagem, altura, pontos, primeiro) {
  const p = PAISAGENS[paisagem];
  const seq = [[180, altura + 6], [180, altura - 36], ...pontos, [180, -34]];
  let d = `M${seq[0]}`;
  for (let i = 1; i < seq.length; i++) {
    const [x0, y0] = seq[i - 1], [x1, y1] = seq[i], m = (y0 + y1) / 2;
    d += ` C${x0} ${m} ${x1} ${m} ${x1} ${y1}`;
  }
  const morro = `M-1400 0Q-900-40-400 6Q-100-46 120-8T500-22Q640-40 760 4Q1200 40 1760-10V${altura + (primeiro ? 400 : 50)}H-1400z`;
  const enfeites = pontos.map(([x, y], i) => p.d[i % p.d.length](x > 180 ? 52 + (i * 37) % 40 : 308 - (i * 37) % 40, y + 14)).join('');
  return `<svg class="cena" viewBox="0 0 360 ${altura}" aria-hidden="true"><path d="${morro}" fill="${p.a}"/>
<path d="M-1400 ${altura * .5}Q-800 ${altura * .4}-400 ${altura * .55}Q0 ${altura * .4} 240 ${altura * .56}T760 ${altura * .5}T1760 ${altura * .5}V${altura + (primeiro ? 400 : 50)}H-1400z" fill="${p.b}" opacity=".55"/>
<path d="${d}" fill="none" stroke="#f3d79a" stroke-width="34" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="4 14" stroke-linecap="round"/>${enfeites}</svg>`;
}

export const nuvens = '<svg class="cena" viewBox="0 0 360 250" aria-hidden="true"><circle cx="292" cy="96" r="34" fill="#ffe05c"/><path d="M24 150q8-26 34-18q12-26 42-10q30-5 28 28zM196 190q10-20 30-12q15-18 35 0q18 0 15 14z" fill="#fff"/><path d="M180 262v-84" stroke="#35180C" stroke-width="7" stroke-linecap="round"/><path d="M182 180l62 16-62 20z" fill="#FBBA00" stroke="#35180C" stroke-width="4" stroke-linejoin="round"/></svg>';

const I = {
  estrela: '<path d="M0-15l4.4 9.6 10.6 1.2-7.8 7.2 2 10.4L0 8.2l-9.2 5.2 2-10.4-7.8-7.2 10.6-1.2z" fill="currentColor"/>',
  check: '<path d="M-11 1l8 8 15-17" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
  cadeado: '<path d="M-9-1h18v13H-9zM-6-1v-5a6 6 0 0 1 12 0v5" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>',
  relogio: '<circle r="13" fill="none" stroke="currentColor" stroke-width="5"/><path d="M0-7V0l5 4" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>',
  girar: '<path d="M11-6A12.5 12.5 0 1 0 12 5M12-14v9H3" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  fogo: '<path d="M0-16c2 9 13 12 11 22c-1 6-6 9-11 9s-11-3-11-9c0-7 7-9 11-22z" fill="currentColor"/>',
  trilha: '<path d="M-10 13C-16 2 12 4 8-4S-8-8-2-14" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="9" cy="11" r="4" fill="currentColor"/>',
  engrenagem: '<circle r="7" fill="none" stroke="currentColor" stroke-width="6"/><path d="M0-15v5M0 10v5M-15 0h5M10 0h5M-10.6-10.6l3.5 3.5M7.1 7.1l3.5 3.5M-10.6 10.6l3.5-3.5M7.1-7.1l3.5-3.5" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  escudo: '<path d="M0-15l13 5v9c0 8-6 13-13 16c-7-3-13-8-13-16v-9z" fill="currentColor"/>',
  folha: '<path d="M-12 12C-16-8 0-16 14-14C15 2 6 14-8 9M-12 13L4-4" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  onda: '<path d="M-15-5q5-8 10 0t10 0 10 0M-15 7q5-8 10 0t10 0 10 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  livro: '<path d="M0-9C-5-13-11-13-15-11V10C-11 8-5 8 0 12C5 8 11 8 15 10V-11C11-13 5-13 0-9z" fill="currentColor"/>',
  coracao: '<path d="M0 14C-22-1-14-15-6-13C-2-12 0-8 0-8S2-12 6-13C14-15 22-1 0 14z" fill="currentColor"/>',
  sol: '<circle r="7" fill="currentColor"/><path d="M0-15v3M0 12v3M-15 0h3M12 0h3M-10.6-10.6l2 2M8.6 8.6l2 2M-10.6 10.6l2-2M8.6-8.6l2-2" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  pata: '<ellipse cy="6" rx="9" ry="7.5" fill="currentColor"/><circle cx="-11" cy="-3" r="4" fill="currentColor"/><circle cx="-4.5" cy="-9" r="4.3" fill="currentColor"/><circle cx="4.5" cy="-9" r="4.3" fill="currentColor"/><circle cx="11" cy="-3" r="4" fill="currentColor"/>',
  barraca: '<path d="M0-13L15 12H5L0 1l-5 11h-10z" fill="currentColor"/>',
  vaso: '<path d="M-7-14H7v4c0 3 7 5 7 12c0 7-5 12-9 12H-5c-4 0-9-5-9-12c0-7 7-9 7-12z" fill="currentColor"/>',
  caiaque: '<path d="M-16-2Q0 6 16-2Q12 9 0 9T-16-2z" fill="currentColor"/><path d="M-8-13L9 4" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  coroa: '<path d="M-14 11V-9l8 8L0-13L6-1l8-8v20z" fill="currentColor"/>',
  bussola: '<circle r="13" fill="none" stroke="currentColor" stroke-width="4"/><path d="M7-7L3 3L-7 7L-3-3z" fill="currentColor"/>',
  bandeira: '<path d="M-11 15V-14" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M-8-13q6-3 11 0t11 0V3q-6 3-11 0t-11 0z" fill="currentColor"/>',
  flor: '<circle cx="-7" cy="0" r="6" fill="currentColor"/><circle cx="7" cy="0" r="6" fill="currentColor"/><circle cy="-7" r="6" fill="currentColor"/><circle cy="7" r="6" fill="currentColor"/>',
};
export const icone = (n, t = 28) => `<svg class="ic" viewBox="-18 -18 36 36" width="${t}" height="${t}" aria-hidden="true">${I[n]}</svg>`;

const CORES_D = ['#0a4da3', '#1c8a3c', '#c9102f', '#0f8f9c', '#6b3fa0', '#d8572a'];
export function distintivo(nomeIcone, i, ganho = true) {
  const c = ganho ? CORES_D[i % CORES_D.length] : 'none';
  return `<svg class="distintivo${ganho ? '' : ' vazio'}" viewBox="-54 -50 112 112" aria-hidden="true">${ganho ? '<path d="M-44-40h88v52L0 48-44 12z" transform="translate(4 6)" fill="#35180C"/>' : ''}
<path d="M-44-40h88v52L0 48-44 12z" fill="${c}" stroke="${ganho ? '#fff' : '#35180C'}" stroke-width="${ganho ? 7 : 4}" stroke-linejoin="round" ${ganho ? '' : 'stroke-dasharray="8 8" opacity=".55"'}/><g transform="translate(0 -8) scale(1.45)" color="${ganho ? '#fff' : '#35180C'}" ${ganho ? '' : 'opacity=".45"'}>${I[nomeIcone]}</g></svg>`;
}

export const listras = '<svg class="listras" viewBox="0 0 360 700" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60l33 16L0 94zM0 230l26 13-26 15zM0 480l31 15-31 17zM360 130l-32 15 32 18zM360 380l-27 14 27 16zM360 600l-34 16 34 20z" fill="#35180C"/><path d="M0 145l20 9-20 10zM360 255l-19 9 19 10zM0 370l18 9-18 10zM360 500l-20 9 20 10z" fill="#C18010"/></svg>';

export function cenaFogueira(dias, acesa) {
  const s = Math.min(.8 + dias * .09, 1.75);
  return `<svg class="cena-fogueira" viewBox="0 0 360 360" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><linearGradient id="ceu" x2="0" y2="1"><stop stop-color="#140f45"/><stop offset=".6" stop-color="#4b2f9c"/><stop offset="1" stop-color="#e0668a"/></linearGradient><radialGradient id="luz"><stop stop-color="#ffb347" stop-opacity=".85"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>
<rect x="-1400" width="3160" height="360" fill="url(#ceu)"/>${Array.from({ length: 150 }, (_, i) => `<circle cx="${-700 + i * 67 % 1760}" cy="${i * 41 % 200}" r="${1 + i % 3 * .6}" fill="#fff" opacity=".8"/>`).join('')}
<circle cx="66" cy="60" r="24" fill="#fff3c4"/><circle cx="76" cy="53" r="21" fill="#2a1f69"/>
<path d="M-1400 240H-400Q100 210 210 246T760 230H1760V360H-1400z" fill="#33206f"/>${pinheiro(28, 270, 1, '#241656')}${pinheiro(330, 262, 1.15, '#241656')}<path d="M-1400 304H-400Q180 262 760 300H1760V360H-1400z" fill="#1a1042"/>
${barraca(72, 322, .95)}<g transform="translate(232 214) scale(.5)">${T(dias > 0)}</g>${acesa || dias ? `<circle cx="178" cy="300" r="${60 + s * 45}" fill="url(#luz)"/>${chama(178, 326, s)}` : brasa(178, 326, 1)}</svg>`;
}
