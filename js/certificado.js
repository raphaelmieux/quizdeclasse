// Certificado de conclusão: código que nasce do nome, do clube e da classe, e a imagem para guardar.
// O código é conta feita no próprio aparelho: serve para conferir, não é assinatura de segurança.
import { SPRITES, CENAS } from './sprites.js';

const LETRAS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // sem I, L, O e U, que confundem
export const SITE = 'raphaelmieux.github.io/quizdeclasse';

export const arrumar = (t) => String(t).normalize('NFC').replace(/\s+/g, ' ').trim();
// acento, maiúscula, pontuação e a palavra "Clube" na frente não mudam o código
export const simples = (t) => arrumar(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const simplesClube = (t) => simples(t).replace(/^clube (de desbravadores )?(?=.)/, '');

export async function codigo(nome, clube, classe) {
  const texto = ['quizdeclasse', 1, simples(nome), simplesClube(clube), classe].join('|');
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)));
  const l = Array.from({ length: 10 }, (_, i) => LETRAS[b[i] % 32]).join('');
  return `QC-${l.slice(0, 5)}-${l.slice(5)}`;
}
const limpo = (c) => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^QC/, '').replace(/O/g, '0').replace(/[IL]/g, '1');
export const conferir = async (nome, clube, classe, cod) => limpo(cod) === limpo(await codigo(nome, clube, classe));

export function problema(nome, clube) {
  if (simples(nome).split(' ').filter((p) => p.length > 1).length < 2) return 'Escreva o nome e o sobrenome.';
  if (simplesClube(clube).length < 2) return 'Escreva o nome do clube.';
  return '';
}

// ---------- quem emite e quando ----------
export const completa = (classe, estado) => classe.nos.every((n) => estado.nos[n.id]);
export const temDireito = (classe, estado) => !!estado.cert?.datas[classe.id] || completa(classe, estado);
// o nome só entra uma vez; a data é a do fim da trilha e não muda mais
export function emitir(estado, classe, nome, clube, agora = Date.now()) {
  if (!temDireito(classe, estado)) return null;
  estado.cert ||= { nome: arrumar(nome), clube: arrumar(clube), em: agora, datas: {} };
  estado.cert.datas[classe.id] ||= Math.max(...classe.nos.map((n) => +estado.nos[n.id] || 0)) || agora;
  return estado.cert;
}

// ---------- imagem ----------
const abrir = (src) => new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = src; });
export async function desenhar({ nome, clube, data, cod, classe }) {
  const L = 1600, H = 1130, tinta = '#35180C';
  const [folha, cena] = await Promise.all([abrir('img/arte.png'), abrir('img/inicio.png'), document.fonts.load('40px Pixel'), document.fonts.load('40px Arcade')]);
  const tela = document.createElement('canvas'); tela.width = L; tela.height = H;
  const c = tela.getContext('2d'); c.imageSmoothingEnabled = false; c.textAlign = 'center'; c.textBaseline = 'middle';
  const bloco = (x, y, l, a, cor) => { c.fillStyle = cor; c.fillRect(x, y, l, a); };
  const texto = (t, y, tam, fonte, cor = tinta, max = 1320, x = L / 2) => {
    do c.font = `${tam}px ${fonte}, monospace`; while (c.measureText(t).width > max && (tam -= 2) > 16);
    c.fillStyle = cor; c.fillText(t, x, y);
  };
  bloco(0, 0, L, H, tinta); bloco(12, 12, L - 24, H - 24, classe.cor); bloco(44, 44, L - 88, H - 88, tinta); bloco(52, 52, L - 104, H - 104, '#fff8e6');
  for (const [x, y] of [[12, 12], [L - 60, 12], [12, H - 60], [L - 60, H - 60]]) { bloco(x, y, 48, 48, tinta); bloco(x + 8, y + 8, 32, 32, '#FBBA00'); }
  bloco(52, 52, L - 104, 176, classe.cor); bloco(52, 228, L - 104, 8, tinta);
  const claro = classe.escura ? tinta : '#fff';
  texto('CERTIFICADO', 122, 72, 'Arcade', claro);
  texto('Quiz de Classe', 190, 44, 'Pixel', claro);
  texto('Este certificado é de', 292, 42, 'Pixel');
  texto(nome, 366, 52, 'Arcade');
  bloco(240, 410, 1120, 4, '#C18010');
  texto(/^clube\b/i.test(clube) ? clube : `Clube ${clube}`, 450, 46, 'Pixel');
  texto('que concluiu todas as fases da trilha de', 528, 42, 'Pixel');
  texto(classe.nome, 600, 48, 'Arcade', classe.escura ? '#6E5C00' : classe.cor);
  texto(`em ${new Date(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}`, 672, 42, 'Pixel');
  const [cl, ca] = CENAS.inicio;
  c.drawImage(cena, 0, 0, cl, ca, 84, H - 90 - ca * 2, cl * 2, ca * 2);
  const [sx, sy, sl, sa] = SPRITES['tigre-feliz-g'];
  c.drawImage(folha, sx, sy, sl, sa, L - 90 - sl * 3, H - 100 - sa * 3, sl * 3, sa * 3);
  bloco(540, 752, 520, 132, tinta); bloco(548, 760, 504, 116, '#fff');
  texto('Código para conferir', 790, 32, 'Pixel', tinta, 480, 800);
  texto(cod, 842, 32, 'Arcade', tinta, 480, 800);
  texto(`Confira em ${SITE}`, 920, 32, 'Pixel', tinta, 640, 800);
  texto('Distintivos, Conferir um certificado', 954, 30, 'Pixel', tinta, 640, 800);
  texto('Certificado de estudo. Não substitui a investidura nem as', 1006, 27, 'Pixel', '#6b4a38', 640, 800);
  texto('atividades práticas do cartão. Projeto sem vínculo oficial.', 1036, 27, 'Pixel', '#6b4a38', 640, 800);
  return new Promise((ok, falha) => tela.toBlob((b) => (b ? ok(b) : falha(new Error('imagem'))), 'image/png'));
}
