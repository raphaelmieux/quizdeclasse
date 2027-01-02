// Regras do jogo, sem nada de tela: revisão espaçada, montagem das fases e união de backups.
export const INTERVALOS = [3, 7, 14, 30, 60];
export const TOTAL_REVISAO = 10;
export const TOTAL_DESAFIO = 10;
export const MINIMO_DESAFIO = 8;

export const hoje = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);

export const estadoNovo = () => ({
  v: 1, classe: 'amigo', itens: {}, nos: {}, rec: {}, dist: {}, dias: [], seq: 0, combo: { n: 0, t: 0 }, pend: [], cert: null,
  ajustes: { som: true, musica: true, volume: 5, trilha: 0, cheia: true, calmo: false, livre: false }, mod: 0,
});

export function embaralhar(lista, rnd = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- revisão espaçada ----------
// f: degrau do intervalo, d: dia da próxima revisão, u: dia do último acerto,
// n: acertos em dias diferentes desde o último erro, e: erros, t: quando mudou
export function registrar(estado, id, acertou, dia = hoje(), agora = Date.now()) {
  const i = estado.itens[id] || { f: 0, d: dia, u: -1, n: 0, e: 0 };
  if (!acertou) {
    Object.assign(i, { f: 0, n: 0, d: dia + 1, e: i.e + 1, x: dia });
  } else if (i.u !== dia && i.x !== dia) {
    // quem errou hoje só sobe de degrau amanhã
    if (i.f === 0 || dia >= i.d) {
      i.d = dia + INTERVALOS[Math.min(i.f, INTERVALOS.length - 1)];
      i.f++;
    }
    i.n++;
    i.u = dia;
  }
  i.t = agora;
  estado.itens[id] = i;
}

export const dominado = (i) => !!i && i.n >= 2;

export function marcarDia(estado, dia = hoje()) {
  if (!estado.dias.includes(dia)) estado.dias = [...estado.dias, dia].sort((a, b) => a - b);
}

export function fogueira(estado, dia = hoje()) {
  const s = new Set(estado.dias);
  let atual = 0;
  for (let d = s.has(dia) ? dia : dia - 1; s.has(d); d--) atual++;
  let maior = 0, corrida = 0, ant = null;
  for (const d of estado.dias) {
    corrida = ant !== null && d === ant + 1 ? corrida + 1 : 1;
    maior = Math.max(maior, corrida);
    ant = d;
  }
  return { atual, maior, hoje: s.has(dia), total: s.size };
}

// ---------- trilha ----------
export function indexar(classe) {
  classe.q = new Map();
  classe.trechos.forEach((t, ti) => t.licoes.forEach((l) => l.questoes.forEach((q) => {
    q.licao = l; q.trecho = ti;
    if (l.seg) q.seg = 1;
    classe.q.set(q.id, q);
  })));
  classe.nos = classe.trechos.flatMap((t, ti) => {
    const base = `${classe.id}/${t.id}`;
    const nos = [];
    const meio = t.licoes.length >= 4 ? Math.ceil(t.licoes.length / 2) : 0;
    t.licoes.forEach((l, i) => {
      nos.push({ id: `${base}/${l.id}`, tipo: 'licao', licao: l, trecho: ti, nome: l.nome });
      if (i + 1 === meio) nos.push({ id: `${base}/revisao-1`, tipo: 'revisao', trecho: ti, nome: 'Revisão', ate: meio });
    });
    nos.push({ id: `${base}/revisao-2`, tipo: 'revisao', trecho: ti, nome: 'Grande revisão', ate: t.licoes.length });
    nos.push({ id: `${base}/desafio`, tipo: 'desafio', trecho: ti, nome: 'Desafio do relógio' });
    return nos;
  });
  return classe;
}

export const noAtual = (classe, estado) => {
  const i = classe.nos.findIndex((n) => !estado.nos[n.id]);
  return i < 0 ? classe.nos.length : i;
};

// ---------- mudar o formato de uma questão, para o erro não voltar igual ----------
const preencher = (p, r) => p.replace('____', r);

export function variante(q, rnd = Math.random) {
  const base = { ...q, variante: true };
  const sorte = (l) => l[Math.floor(rnd() * l.length)];
  if (q.tipo === 'mc' || q.tipo === 'pistas') {
    const certa = rnd() < 0.5;
    const r = certa ? q.certa : sorte(q.erradas);
    const p = q.tipo === 'pistas' ? q.pistas.join(' ') + ' Quem sou eu?' : q.p;
    return p.includes('____')
      ? { ...base, tipo: 'vf', p: preencher(p, r), certa, correta: q.certa }
      : { ...base, tipo: 'vf', p, resposta: r, certa, correta: q.certa };
  }
  if (q.tipo === 'ord') {
    const i = Math.floor(rnd() * (q.itens.length - 1));
    const certa = q.itens[i + 1];
    const erradas = embaralhar(q.itens.filter((_, k) => k !== i && k !== i + 1), rnd).slice(0, 3);
    if (erradas.length < 2) return q;
    return { ...base, tipo: 'mc', p: `Na ordem certa, o que vem logo depois de “${q.itens[i]}”?`, certa, erradas };
  }
  if (q.tipo === 'par') {
    const [a, certa] = sorte(q.pares);
    const erradas = embaralhar(q.pares.map((x) => x[1]).filter((x) => x !== certa), rnd).slice(0, 3);
    return { ...base, tipo: 'mc', p: `O que combina com “${a}”?`, certa, erradas };
  }
  return q;
}

// ---------- escolha de questões ----------
// Prioridade: vencidas, depois as mais erradas, depois as vistas há mais tempo.
export function prioridade(estado, ids, dia, rnd = Math.random) {
  const peso = (id) => {
    const i = estado.itens[id];
    return (i.d <= dia ? 1000 + (dia - i.d) : 0) + (dominado(i) ? 0 : 60) + Math.min(i.e, 5) * 20 - i.f * 5 + rnd() * 8;
  };
  return ids.filter((id) => estado.itens[id]).map((id) => [peso(id), id]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

const vistas = (classes, estado, filtro = () => true) =>
  classes.flatMap((c) => [...c.q.values()]).filter((q) => estado.itens[q.id] && filtro(q));

const buscar = (classes, id) => { for (const c of classes) if (c.q.has(id)) return c.q.get(id); return null; };

function escolher(classes, estado, dia, n, filtro, rnd) {
  const ids = vistas(classes, estado, filtro).map((q) => q.id);
  return prioridade(estado, ids, dia, rnd).slice(0, n).map((id) => buscar(classes, id));
}

const variar = (qs, chance, rnd) => qs.map((q) => (rnd() < chance ? variante(q, rnd) : q));

// Na trilha, cada grupo (as lições que terminam em um desafio) só usa as próprias perguntas.
// O que é de grupos anteriores volta na revisão do dia, na Fogueira.
const devida = (i, dia) => i.d <= dia;
const porCorrigir = (i) => i.e > 0 && i.n === 0;
// primeiro o que tem motivo para voltar, depois o que não aparece há mais tempo: assim nenhuma se repete demais
const rodizio = (qs, estado, motivo) => qs.filter((q) => estado.itens[q.id])
  .map((q) => [motivo(estado.itens[q.id]) ? 0 : 1, estado.itens[q.id].t, q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);

export function montarLicao(classe, licao, estado, dia = hoje(), rnd = Math.random) {
  // a primeira lição de um grupo ainda não tem o que retomar: começa direto no assunto novo
  const outras = classe.trechos.find((t) => t.licoes.includes(licao)).licoes.filter((l) => l !== licao).flatMap((l) => l.questoes);
  const aquecer = variar(rodizio(embaralhar(outras, rnd), estado, (i) => devida(i, dia)).slice(0, 2), 0.6, rnd).map((q) => ({ ...q, aquecimento: true }));
  const refazendo = licao.questoes.some((q) => estado.itens[q.id]);
  const novas = [1, 2, 3].flatMap((n) => embaralhar(licao.questoes.filter((q) => q.nivel === n), rnd));
  return { aquecer, questoes: refazendo ? variar(embaralhar(novas, rnd), 0.4, rnd) : novas };
}

export function montarRevisao(classe, trecho, ate, estado, rnd = Math.random) {
  // uma de cada lição por vez, para o grupo inteiro aparecer
  const filas = embaralhar(classe.trechos[trecho].licoes.slice(0, ate), rnd).map((l) => rodizio(embaralhar(l.questoes, rnd), estado, porCorrigir));
  const qs = [];
  for (let k = 0; qs.length < TOTAL_REVISAO && filas.some((f) => f[k]); k++) qs.push(...filas.map((f) => f[k]).filter(Boolean));
  return variar(embaralhar(qs.slice(0, TOTAL_REVISAO), rnd), 0.55, rnd);
}

export const vencidas = (classes, estado, dia = hoje()) => vistas(classes, estado, (q) => estado.itens[q.id].d <= dia).length;

export function montarDiaria(classes, estado, dia = hoje(), rnd = Math.random) {
  const devidas = escolher(classes, estado, dia, 12, (q) => estado.itens[q.id].d <= dia, rnd);
  const qs = devidas.length >= 6 ? devidas : escolher(classes, estado, dia, 8, () => true, rnd);
  return variar(embaralhar(qs, rnd), 0.55, rnd);
}

export function montarDesafio(classe, trecho, estado, rnd = Math.random) {
  let lentas = 0;
  const caber = (q) => (q.tipo === 'ord' || q.tipo === 'par' ? ++lentas <= 2 : true);
  const daqui = embaralhar(classe.trechos[trecho].licoes.flatMap((l) => l.questoes).filter((q) => !q.seg), rnd);
  // as que acabaram de cair ficam por último, e as mais difíceis vêm antes
  const quando = (q) => estado.itens[q.id]?.t || 0;
  const recentes = new Set([...daqui].sort((a, b) => quando(b) - quando(a)).slice(0, TOTAL_DESAFIO).filter(quando));
  const ordem = (q) => (recentes.has(q) ? 2 : 0) + (q.nivel > 1 ? 0 : 1);
  return embaralhar(daqui.sort((a, b) => ordem(a) - ordem(b)).filter(caber).slice(0, TOTAL_DESAFIO), rnd);
}

// Tempo proporcional ao tanto de leitura, pensado para quem tem 10 anos.
export function tempoDesafio(questoes, calmo = false) {
  const s = questoes.reduce((soma, q) => {
    const texto = [q.p, q.certa, ...(q.erradas || []), ...(q.itens || []), ...(q.pares || []).flat(), ...(q.pistas || [])].filter((x) => typeof x === 'string').join(' ');
    return soma + 4 + texto.length / 14 + (q.tipo === 'ord' || q.tipo === 'par' ? 8 : 0);
  }, 0);
  return Math.ceil((s * (calmo ? 1.6 : 1)) / 5) * 5;
}

// ---------- correções: nenhuma resposta errada fica para trás ----------
export function anotarErro(estado, id, acertou) {
  const resto = (estado.pend || []).filter((x) => x !== id);
  estado.pend = acertou ? resto : [...resto, id];
}
// a pergunta volta no formato original, para a criança corrigir a própria resposta
export function montarCorrecao(classes, estado) {
  const qs = (estado.pend || []).map((id) => buscar(classes, id)).filter(Boolean);
  estado.pend = qs.map((q) => q.id);
  return qs.map((q) => ({ ...q, volta: true }));
}

// ---------- para o instrutor: em que lições a criança mais errou ----------
export const gabarito = (q) => q.itens ? q.itens.join(' > ') : q.pares ? q.pares.map((p) => p.join(': ')).join('; ') : typeof q.certa === 'boolean' ? (q.certa ? 'Certo' : 'Errado') : q.certa;
// só entra o que ainda não foi dominado; quem acerta em dois dias diferentes sai da lista
export function paraReforcar(classe, estado) {
  const licoes = classe.trechos.flatMap((t) => t.licoes.map((l) => {
    const qs = l.questoes.filter((q) => estado.itens[q.id]?.e > 0 && !dominado(estado.itens[q.id]));
    qs.sort((a, b) => estado.itens[b.id].e - estado.itens[a.id].e);
    return { licao: l, trecho: t, questoes: qs, erros: qs.reduce((n, q) => n + estado.itens[q.id].e, 0) };
  }));
  return licoes.filter((x) => x.questoes.length).sort((a, b) => b.questoes.length - a.questoes.length || b.erros - a.erros);
}

// ---------- combo: acertos seguidos comemorados em degraus ----------
// Atravessa lições, revisões, desafios e dias; só um erro zera. n: acertos agora, t: quando mudou
export function contarCombo(estado, certo, agora = Date.now()) {
  estado.combo = { n: certo ? (estado.combo?.n || 0) + 1 : 0, t: agora };
  estado.seq = Math.max(estado.seq, estado.combo.n);
  return estado.combo.n;
}
export const COMBOS = [[3, 'Boa sequência!'], [5, 'Que garra!'], [8, 'Rugido de tigre!'], [10, 'Imparável!'], [15, 'Mestre da trilha!'], [20, 'Lendário!']];
export function combo(n) {
  const grau = COMBOS.filter(([m]) => n >= m).length;
  // depois do último degrau, festa a cada 10
  const festa = COMBOS.some(([m]) => m === n) || (n > 20 && n % 10 === 0);
  return { grau, festa, nome: grau ? COMBOS[grau - 1][1] : '' };
}

// ---------- montar a sequência: tirar de um lugar e pôr em outro ----------
export function encaixar(ordem, item, lugar) {
  const de = ordem.indexOf(item), r = ordem.filter((x) => x !== item);
  if (lugar === null) return r;
  r.splice(Math.min(de >= 0 && de < lugar ? lugar - 1 : lugar, r.length), 0, item);
  return r;
}

// ---------- juntar o progresso deste aparelho com o do backup ----------
// o aparelho a tem algum avanço que ainda não está em b?
export function falta(a, b) {
  const nova = (x = {}, y = {}, pior) => Object.keys(x).some((k) => !(k in y) || pior(x[k], y[k]));
  return nova(a.itens, b.itens, (x, y) => x.t > y.t) || nova(a.nos, b.nos, () => false) || nova(a.rec, b.rec, (x, y) => x < y) || nova(a.dist, b.dist, () => false)
    || (a.dias || []).some((d) => !(b.dias || []).includes(d)) || (a.seq || 0) > (b.seq || 0) || (a.combo?.t || 0) > (b.combo?.t || 0) || (!!a.cert && (!b.cert || nova(a.cert.datas, b.cert.datas, () => false)));
}
export function mesclar(a, b) {
  const r = { ...estadoNovo(), ...a, itens: { ...a.itens }, nos: { ...a.nos }, rec: { ...a.rec }, dist: { ...a.dist } };
  for (const [k, v] of Object.entries(b.itens || {})) if (!r.itens[k] || v.t > r.itens[k].t) r.itens[k] = v;
  for (const [k, v] of Object.entries(b.nos || {})) r.nos[k] = Math.max(v, r.nos[k] || 0);
  for (const [k, v] of Object.entries(b.rec || {})) r.rec[k] = Math.min(v, r.rec[k] ?? Infinity);
  for (const [k, v] of Object.entries(b.dist || {})) r.dist[k] = Math.min(v, r.dist[k] ?? Infinity);
  r.dias = [...new Set([...(a.dias || []), ...(b.dias || [])])].sort((x, y) => x - y);
  r.seq = Math.max(a.seq || 0, b.seq || 0);
  r.combo = { ...((b.combo?.t || 0) > (a.combo?.t || 0) ? b : r).combo }; // vale o do último aparelho usado
  // o certificado tem um dono só: vale o nome que foi confirmado primeiro
  const cs = [a.cert, b.cert].filter(Boolean).sort((x, y) => x.em - y.em);
  r.cert = cs.length ? { ...cs[0], datas: { ...cs[1]?.datas, ...cs[0].datas } } : null;
  r.pend = a.pend || []; // o que falta corrigir é da partida deste aparelho
  return r;
}
