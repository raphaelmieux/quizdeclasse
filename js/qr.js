// Gerador de QR code (texto em bytes, versões 1 a 13), sem depender de ninguém.
// qr(texto) devolve uma lista de linhas de 0 e 1.
const EC = { M: [10, 16, 26, 18, 24, 16, 18], L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26] }; // correção por bloco
const BLOCOS = { M: [1, 1, 1, 2, 2, 4, 4], L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4] };
const alinhos = (v) => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, passo = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2; return [6, ...Array.from({ length: n - 1 }, (_, i) => v * 4 + 10 - passo * (n - 2 - i))]; };
const total = (v) => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r >> 3; };
const cabe = (v, n) => total(v) - EC[n][v - 1] * BLOCOS[n][v - 1];

const vezes = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >> 7) * 0x11d); z ^= ((b >> i) & 1) * a; } return z; };
function corrigir(dados, grau) {
  const g = Array(grau).fill(0); g[grau - 1] = 1;
  for (let i = 0, raiz = 1; i < grau; i++, raiz = vezes(raiz, 2)) for (let j = 0; j < grau; j++) { g[j] = vezes(g[j], raiz); if (j + 1 < grau) g[j] ^= g[j + 1]; }
  const r = Array(grau).fill(0);
  for (const b of dados) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= vezes(c, f); }); }
  return r;
}
const MASCARAS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

function castigo(m) { // quanto menor, mais fácil de ler
  const n = m.length; let p = 0, pretos = 0;
  for (const g of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < n; a++) {
    let s = ''; for (let b = 0; b < n; b++) s += g(a, b);
    for (const t of s.match(/0{5,}|1{5,}/g) ?? []) p += t.length - 2;
    s = `0000${s}0000`; for (let i = 0; i + 11 <= s.length; i++) { const t = s.slice(i, i + 11); if (t === '10111010000' || t === '00001011101') p += 40; }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { pretos += m[y][x]; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3; }
  return p + Math.floor(Math.abs(pretos * 20 - n * n * 10) / (n * n)) * 10;
}

export function qr(texto) {
  const b = [...new TextEncoder().encode(texto)];
  let v, nivel;
  for (nivel of ['M', 'L']) { v = EC[nivel].findIndex((_, i) => b.length * 8 + 4 + (i + 1 > 9 ? 16 : 8) <= cabe(i + 1, nivel) * 8) + 1; if (v) break; }
  if (!v) throw new Error('texto comprido demais');
  // dados
  const n = v * 4 + 17, limite = cabe(v, nivel), bin = (x, t) => x.toString(2).padStart(t, '0');
  let bits = `0100${bin(b.length, v > 9 ? 16 : 8)}${b.map((x) => bin(x, 8)).join('')}`;
  bits += '0'.repeat(Math.min(4, limite * 8 - bits.length)); bits += '0'.repeat(-bits.length & 7);
  const dados = bits.match(/.{8}/g).map((x) => parseInt(x, 2));
  for (let i = 0; dados.length < limite; i++) dados.push(i % 2 ? 0x11 : 0xec);
  // blocos intercalados
  const q = BLOCOS[nivel][v - 1], ec = EC[nivel][v - 1], curto = Math.floor(limite / q), curtos = q - limite % q, partes = [], final = [];
  for (let i = 0, k = 0; i < q; i++) { const t = curto + (i >= curtos); partes.push(dados.slice(k, k + t)); k += t; }
  for (let i = 0; i <= curto; i++) for (const p of partes) if (i < p.length) final.push(p[i]);
  const cs = partes.map((p) => corrigir(p, ec));
  for (let i = 0; i < ec; i++) for (const c of cs) final.push(c[i]);
  // desenho fixo
  const m = Array.from({ length: n }, () => Array(n).fill(0)), fixo = m.map((l) => l.map(() => false));
  const poe = (x, y, c) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = +!!c; fixo[y][x] = true; } };
  for (let i = 0; i < n; i++) { poe(6, i, i % 2 === 0); poe(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); poe(cx + x, cy + y, d !== 2 && d !== 4); }
  const al = alinhos(v), u = al.length - 1;
  al.forEach((cy, i) => al.forEach((cx, j) => { if ((i === 0 && j === 0) || (i === 0 && j === u) || (i === u && j === 0)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) poe(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  const formato = (masc) => {
    const d = ((nivel === 'L' ? 1 : 0) << 3) | masc; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
    const f = ((d << 10) | r) ^ 0x5412, bit = (i) => (f >> i) & 1;
    for (let i = 0; i <= 5; i++) poe(8, i, bit(i));
    poe(8, 7, bit(6)); poe(8, 8, bit(7)); poe(7, 8, bit(8));
    for (let i = 9; i < 15; i++) poe(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) poe(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) poe(8, n - 15 + i, bit(i));
    poe(8, n - 8, 1);
  };
  formato(0);
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25); const f = (v << 12) | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = Math.floor(i / 3); poe(a, c, (f >> i) & 1); poe(c, a, (f >> i) & 1); } }
  // dados em ziguezague
  let i = 0;
  for (let dir = n - 1; dir >= 1; dir -= 2) {
    if (dir === 6) dir = 5;
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = dir - j, y = ((dir + 1) & 2) === 0 ? n - 1 - k : k; if (!fixo[y][x] && i < final.length * 8) { m[y][x] = (final[i >> 3] >> (7 - (i & 7))) & 1; i++; } }
  }
  // escolhe a máscara mais fácil de ler
  const troca = (k) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixo[y][x] && MASCARAS[k](x, y) === 0) m[y][x] ^= 1; };
  let melhor = 0, menor = Infinity;
  for (let k = 0; k < 8; k++) { troca(k); formato(k); const p = castigo(m); if (p < menor) { menor = p; melhor = k; } troca(k); }
  troca(melhor); formato(melhor);
  return m;
}
