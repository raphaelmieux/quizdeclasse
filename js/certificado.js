// Certificado de conclusão: código que nasce do nome, do clube e da classe, e a imagem para guardar.
// O código é conta feita no próprio aparelho: serve para conferir, não é assinatura de segurança.
import { SPRITES } from './sprites.js';
import { PAISAGENS, linhasDo, coresDo } from './arte.js';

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
// o chão do jogo mora na folha de estilo: pega o mesmo desenho de lá
async function ladrilho(classe) {
  const e = document.createElement('i'); e.className = classe; e.hidden = true; document.body.append(e);
  const url = getComputedStyle(e).backgroundImage.match(/url\("?(.*?)"?\)/)?.[1]; e.remove();
  return url ? abrir(url) : null;
}
const Z = 4; // cada ponto da arte ocupa 4 pixels da imagem
export async function desenhar({ nome, clube, data, cod, classe, paisagem }) {
  const L = 1600, H = 1130, tinta = '#35180C', meio = L / 2, p = PAISAGENS[paisagem];
  const [folha, chao, onda] = await Promise.all([abrir('img/arte.png'), ladrilho(`chao-${paisagem}`), ladrilho(`onda-${paisagem}`), document.fonts.load('40px Pixel'), document.fonts.load('40px Arcade')]);
  const tela = document.createElement('canvas'); tela.width = L; tela.height = H;
  const c = tela.getContext('2d'); c.imageSmoothingEnabled = false; c.textAlign = 'center'; c.textBaseline = 'middle';
  const bloco = (x, y, l, a, cor) => { c.fillStyle = cor; c.fillRect(x, y, l, a); };
  const figura = (n, x, y) => { const [sx, sy, l, a, px, py] = SPRITES[n]; c.drawImage(folha, sx, sy, l, a, x - px * Z, y - py * Z, l * Z, a * Z); };
  // moldura com os cantos cortados, como os botões do jogo
  const moldura = (x, y, l, a, g, cor) => { bloco(x, y - g, l, g, cor); bloco(x, y + a, l, g, cor); bloco(x - g, y, g, a, cor); bloco(x + l, y, g, a, cor); };
  const texto = (t, y, tam, fonte = 'Pixel', cor = tinta, max = 1040) => {
    const minimo = fonte === 'Arcade' ? 30 : 18;
    do c.font = `${tam}px ${fonte}, monospace`; while (c.measureText(t).width > max && (tam -= 2) >= minimo);
    if (tam < minimo && fonte === 'Arcade') return texto(t, y, 52, 'Pixel', cor, max); // nome muito comprido: letra mais estreita
    c.fillStyle = cor; c.fillText(t, meio, y);
  };

  // a trilha: chão, caminho de ponta a ponta e o que cresce em volta
  for (const im of [chao, onda]) if (im) for (let y = 0; y < H; y += im.height * Z) for (let x = 0; x < L; x += im.width * Z) c.drawImage(im, x, y, im.width * Z, im.height * Z);
  const g = (n) => p.g[n % p.g.length], m = (n) => p.m[n % p.m.length];
  for (let k = 27; k >= -1; k--) figura(`chao-${p.piso}`, 56 * k, 1068 - 28 * k);
  const cor = classe.cor.toLowerCase().slice(1);
  figura(`bloco-${cor}-r-g`, 1476, 330); figura('bandeira', 1476, 326);
  const coisas = [[g(0), 90, 180], [m(0), 70, 330], [g(1), 80, 520], [m(1), 80, 680], [m(2), 1440, 90], [g(2), 1440, 560], [m(0), 1510, 690], [g(3), 1450, 860],
    [m(1), 470, 1090], [g(1), 680, 1070], [m(2), 930, 1080], [g(0), 1130, 1080], [m(0), 1370, 1070], [m(2), 330, 70], [m(1), 1210, 66],
    [g(2), 380, 660], [g(3), 1200, 830]];
  for (const [n, x, y] of coisas.sort((a, b) => a[2] - b[2])) figura(n, x, y);

  // quadro translúcido: a trilha aparece por trás, clara o bastante para ler o texto
  const [x, y, l, a] = [240, 116, 1120, 796];
  bloco(x, y + a + 8, l, 16, '#0003');
  bloco(x, y, l, a, '#fff8e69e');
  moldura(x, y, l, a, 8, tinta); bloco(x, y, l, 12, classe.cor); bloco(x, y + a - 12, l, 12, classe.cor); bloco(x, y, 12, a, classe.cor); bloco(x + l - 12, y, 12, a, classe.cor);
  const pontos = linhasDo(classe, 'g'), cores = coresDo(classe), q = 3, sx = Math.round(meio - pontos[0].length * q / 2), sy = Math.round(y - pontos.length * q / 2);
  pontos.forEach((lin, j) => [...lin].forEach((v, i) => { if (v !== '.') bloco(sx + i * q, sy + j * q, q, q, cores[v]); }));

  const sobe = classe.avancada ? 16 : 0; // a tarja é mais baixa que o círculo
  texto('CERTIFICADO', 246 - sobe, 56, 'Arcade');
  texto('Quiz de Classe', 304 - sobe / 2, 42);
  texto(nome, 384, 48, 'Arcade');
  bloco(320, 424, 960, 4, tinta);
  texto(/^clube\b/i.test(clube) ? clube : `Clube ${clube}`, 462, 48);
  texto('concluiu toda a trilha de', 528, 42);
  c.font = '46px Arcade'; const lt = Math.min(1000, Math.max(440, c.measureText(classe.nome).width + 90));
  bloco(meio - lt / 2, 566, lt, 80, classe.cor); bloco(meio - lt / 2, 638, lt, 8, classe.sombra); moldura(meio - lt / 2, 566, lt, 80, 8, tinta);
  texto(classe.nome, 606, 46, 'Arcade', classe.escura ? tinta : '#fff', lt - 60);
  texto(`em ${new Date(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}`, 692, 42);
  bloco(550, 736, 500, 68, '#fff'); moldura(550, 736, 500, 68, 8, tinta);
  texto(cod, 772, 32, 'Arcade');
  texto(`Confira em ${SITE}`, 838, 34);
  texto('Certificado de estudo. Não substitui a investidura.', 874, 32);
  figura('tigre-feliz-g', 216, 1064);
  return new Promise((ok, falha) => tela.toBlob((b) => (b ? ok(b) : falha(new Error('imagem'))), 'image/png'));
}
