// Efeitos 8-bit gerados na hora e a trilha de fundo, em laço.
let ctx, fundo, volume, carregando, quer;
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
  tique: [[1200, 0, .04]],
};
export function tocar(nome, ligado = true) {
  if (!ligado) return;
  try {
    audio().resume();
    EFEITOS[nome].forEach(([f, q, d]) => nota(f, q, d));
  } catch { /* aparelho sem áudio */ }
}

// O arquivo repete o começo depois do laço: assim a emenda não aparece em nenhum aparelho.
const LACO = 66.6837; // segundos: 20 compassos
export async function musica(ligada) {
  quer = ligada;
  try {
    if (!ligada) { if (volume) volume.gain.setTargetAtTime(0, ctx.currentTime, .1); if (fundo) { fundo.stop(ctx.currentTime + .5); fundo = null; } return; }
    audio().resume();
    if (fundo || carregando) return;
    carregando = true;
    const r = await fetch('audio/trilha.mp3');
    if (!r.ok) return;
    const b = await ctx.decodeAudioData(await r.arrayBuffer());
    if (!quer) return;
    fundo = ctx.createBufferSource(); volume = ctx.createGain();
    Object.assign(fundo, { buffer: b, loop: true, loopStart: 1, loopEnd: 1 + LACO });
    volume.gain.setValueAtTime(0, ctx.currentTime);
    volume.gain.linearRampToValueAtTime(.3, ctx.currentTime + 1.5);
    fundo.connect(volume).connect(ctx.destination);
    fundo.start();
  } catch { /* sem áudio ou sem internet na primeira vez */ } finally { carregando = false; }
}
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
