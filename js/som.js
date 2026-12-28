// Efeitos 8-bit gerados na hora e a trilha de fundo, em laço.
let ctx, tocando, carregando, quer, escolha = 0, baixo = false, relogio;
const audio = () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); return ctx; };
const nota = (f, quando, dur, vol = 0.07) => {
  const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime + quando;
  o.type = 'square'; o.frequency.value = f;
  v.gain.setValueAtTime(vol, t);
  v.gain.setValueAtTime(vol, t + dur * .6);
  v.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(v).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
};
const EFEITOS = {
  certo: [[660, 0, .09], [988, .09, .22]],
  errado: [[262, 0, .13], [208, .13, .22]],
  fim: [[523, 0, .11], [659, .11, .11], [784, .22, .11], [1047, .33, .3]],
  festa: [[523, 0, .11], [659, .11, .11], [784, .22, .11], [1047, .33, .22], [784, .55, .11], [1047, .66, .5], [1319, .66, .5]],
  combo: [[523, 0, .06], [659, .1, .06], [784, .16, .06], [1047, .22, .2]],
  tique: [[1200, 0, .04]],
};
// efeitos gravados; enquanto o arquivo não chega, vale a versão gerada na hora
const GRAVADOS = { certo: .5, errado: .34, fim: .4, festa: .42, combo: .42, tique: .22 };
const prontos = {};
function buscar(nome) {
  prontos[nome] = null;
  fetch(`audio/${nome}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((d) => ctx.decodeAudioData(d))
    .then((b) => { prontos[nome] = b; }).catch(() => { delete prontos[nome]; });
}
export function prepararSons() {
  try { audio(); for (const n in GRAVADOS) if (!(n in prontos)) buscar(n); } catch { /* aparelho sem áudio */ }
}
export function tocar(nome, ligado = true, tom = 0) { // tom: semitons acima, para o combo subir
  if (!ligado) return;
  try {
    audio().resume();
    prepararSons();
    if (prontos[nome]) {
      const f = ctx.createBufferSource(), v = ctx.createGain();
      f.buffer = prontos[nome]; f.playbackRate.value = 2 ** (tom / 12); v.gain.value = GRAVADOS[nome];
      f.connect(v).connect(ctx.destination); f.start();
    } else EFEITOS[nome].forEach(([f, q, d]) => nota(f * 2 ** (tom / 12), q, d));
  } catch { /* aparelho sem áudio */ }
}

// ---------- trilhas ----------
// Cada arquivo repete o começo depois do laço: assim a emenda não aparece em nenhum aparelho.
// laco: segundos da volta; vezes: voltas antes de passar à próxima, quando elas se revezam
export const TRILHAS = [
  { nome: 'Fogueira', arq: 'trilha', laco: 66.6837, vezes: 2 },
  { nome: 'Manhã na mata', arq: 'trilha-2', laco: 48, vezes: 3 },
  { nome: 'Noite estrelada', arq: 'trilha-3', laco: 58.1801, vezes: 2 },
];
const ALTURA = .2, LEITURA = .25, TROCA = 4; // volume normal (5 de 10), parte dele durante a leitura e segundos de passagem
let forca = 1;
// sorteia uma trilha diferente da última, também de uma visita para a outra
const ULTIMA = 'quizdeclasse-trilha';
const sortear = (menos) => { const o = TRILHAS.map((_, i) => i).filter((i) => i !== menos); return o[Math.floor(Math.random() * o.length)]; };
let vez = 0;
try { vez = sortear(Number(localStorage.getItem(ULTIMA) ?? -1)); } catch { vez = sortear(-1); }
const nivel = () => ALTURA * forca * (baixo ? LEITURA : 1);
function nivelar(em) {
  if (!tocando) return;
  tocando.volume.gain.cancelScheduledValues(ctx.currentTime);
  tocando.volume.gain.setTargetAtTime(nivel(), ctx.currentTime, em);
}
// v: de 0 (sem som) a 10; 5 é o normal. A curva acompanha o ouvido: cada passo parece igual ao anterior
export function volumeMusica(v) {
  const f = (v / 5) ** 1.32;
  if (f !== forca) { forca = f; nivelar(.05); }
}
function sair(t, dur) {
  t.volume.gain.cancelScheduledValues(ctx.currentTime);
  t.volume.gain.setTargetAtTime(0, ctx.currentTime, dur / 4);
  t.fonte.stop(ctx.currentTime + dur * 1.5);
}
async function entrar(n) {
  if (carregando) return;
  carregando = true;
  try {
    const t = TRILHAS[n], r = await fetch(`audio/${t.arq}.mp3`);
    if (!r.ok) throw 0;
    const b = await ctx.decodeAudioData(await r.arrayBuffer());
    if (!quer || (escolha && escolha - 1 !== n)) return;
    const fonte = ctx.createBufferSource(), volume = ctx.createGain(), dur = tocando ? TROCA : 1.5;
    Object.assign(fonte, { buffer: b, loop: true, loopStart: 1, loopEnd: 1 + t.laco });
    volume.gain.setValueAtTime(0, ctx.currentTime);
    volume.gain.setTargetAtTime(nivel(), ctx.currentTime, dur / 4);
    fonte.connect(volume).connect(ctx.destination);
    fonte.start();
    if (tocando) sair(tocando, dur);
    tocando = { n, fonte, volume, fim: ctx.currentTime + t.laco * t.vezes };
    vez = n;
    try { localStorage.setItem(ULTIMA, n); } catch { /* sem armazenamento */ }
  } catch { // sem áudio ou sem internet: fica na trilha que já toca e tenta outra mais tarde
    if (tocando) tocando.fim = ctx.currentTime + 60; else vez = (n + 1) % TRILHAS.length;
  } finally {
    carregando = false;
    if (quer && escolha && escolha - 1 !== n && tocando?.n !== escolha - 1) entrar(escolha - 1); // a escolha mudou enquanto carregava
  }
}
// qual: 0 reveza as trilhas; 1, 2 ou 3 fica sempre na mesma
export function musica(ligada, qual = escolha) {
  quer = ligada;
  const mudou = qual !== escolha;
  escolha = qual;
  try {
    if (!ligada) { if (tocando) { sair(tocando, .4); tocando = null; } return; }
    audio().resume();
    if (!tocando) entrar(escolha ? escolha - 1 : vez);
    else if (mudou && escolha && tocando.n !== escolha - 1) entrar(escolha - 1);
    else if (mudou && !escolha) tocando.fim = ctx.currentTime + TRILHAS[tocando.n].laco;
    relogio ||= setInterval(() => { if (quer && !escolha && tocando && ctx.currentTime >= tocando.fim) entrar(sortear(tocando.n)); }, 1000);
  } catch { /* aparelho sem áudio */ }
}
export const trilhaAtual = () => (tocando ? tocando.n + 1 : 0);
// a trilha fica baixinha enquanto a voz lê
export function abafar(sim) {
  baixo = sim;
  nivelar(.15);
}
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
