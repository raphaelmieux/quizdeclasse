// "Ouvir a pergunta": usa a voz do próprio aparelho. Nada é gravado nem enviado pelo jogo.
import { abafar } from './som.js';
const fala = window.speechSynthesis;
let vez = 0, lendo = false, seguras = [];

const vozes = () => (fala ? fala.getVoices().filter((v) => /^pt/i.test(v.lang)) : []);
// primeiro português do Brasil, e de preferência uma voz que funciona sem internet
const escolher = () => vozes().sort((a, b) => nota(b) - nota(a))[0];
const nota = (v) => (/br/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0);
// aparelho sem português: o botão some
const conferir = () => document.documentElement.classList.toggle('sem-voz', !fala || (fala.getVoices().length > 0 && !vozes().length));
conferir();
fala?.addEventListener?.('voiceschanged', conferir);

export const falando = () => lendo;
export function calar() {
  vez++;
  if (!lendo) return;
  lendo = false; seguras = [];
  fala.cancel(); abafar(false);
  document.querySelectorAll('.lendo').forEach((e) => e.classList.remove('lendo'));
}

// deixa o texto como uma pessoa diria
// “1 Samuel” é “primeiro Samuel”; as cartas são “primeira Coríntios”
const VOLUMES = /(^|[^\d:])((?:[123](?:, | e ))*[123]) (Samuel|Reis|Crônicas|Coríntios|Tessalonicenses|Timóteo|Pedro|João)(?![a-zà-ú])/g;
const volumes = (_, antes, ns, livro) => `${antes}${ns.replace(/\d/g, (n) => ['primeir', 'segund', 'terceir'][n - 1] + (/^(Sam|Rei|Crô)/.test(livro) ? 'o' : 'a'))} ${livro}`;
export const dizer = (t) => t.replace(VOLUMES, volumes).replace(/_{2,}/g, ' … ').replace(/(\d+):(\d+)/g, '$1, versículo $2').replace(/(\d)\s*[–-]\s*(\d)/g, '$1 a $2')
  .replace(/\bcap\. /g, 'capítulo ').replace(/, NVI\b/g, '').replace(/\bJA\b/g, 'jota á').replace(/[“”"✓✗×→]/g, ' ').replace(/\s+/g, ' ').trim();

// partes: [elemento que acende, texto]. Uma fala curta por vez: textos longos param no meio em alguns celulares.
export function ler(partes, falhou) {
  if (lendo) return calar();
  if (!fala) return falhou?.();
  const minha = ++vez, voz = escolher();
  fala.cancel(); lendo = true; abafar(true);
  const passo = (i) => {
    if (minha !== vez) return;
    document.querySelectorAll('.lendo').forEach((e) => e.classList.remove('lendo'));
    if (i >= partes.length) return calar();
    const [el, texto] = partes[i], u = new SpeechSynthesisUtterance(dizer(texto));
    u.lang = 'pt-BR'; u.rate = .95; if (voz) u.voice = voz;
    u.onend = () => passo(i + 1);
    u.onerror = () => { if (minha === vez) { calar(); falhou?.(); } };
    seguras = [u]; // sem isto alguns navegadores esquecem a fala no meio
    el?.classList.add('lendo');
    fala.speak(u);
  };
  passo(0);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) calar(); });
