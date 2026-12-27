// Sons curtos gerados na hora, sem arquivos.
let ctx;
const nota = (f, quando, dur, tipo = 'triangle', vol = 0.16) => {
  const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime + quando;
  o.type = tipo; o.frequency.value = f;
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(vol, t + 0.02);
  v.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(v).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.05);
};
const MUSICAS = {
  certo: [[660, 0, .15], [880, .09, .22]],
  errado: [[260, 0, .18], [220, .12, .25]],
  fim: [[523, 0, .2], [659, .12, .2], [784, .24, .35]],
  festa: [[523, 0, .2], [659, .13, .2], [784, .26, .2], [1047, .39, .5], [784, .39, .5], [1319, .62, .7]],
  tique: [[1200, 0, .05]],
};
export function tocar(nome, ligado = true) {
  if (!ligado) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    MUSICAS[nome].forEach(([f, q, d]) => nota(f, q, d));
  } catch { /* aparelho sem áudio */ }
}
