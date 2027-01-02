import { CLASSES } from './config.js';
import * as M from './motor.js';
import * as A from './arte.js';
import { tocar, musica, volumeMusica, prepararSons, TRILHAS } from './som.js';
import * as B from './backup.js';
import * as V from './voz.js';
import * as C from './certificado.js';

const CHAVE = 'quizdeclasse';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const app = $('#app');
const caixa = $('#caixa');

// ---------- progresso guardado no aparelho ----------
let estado = M.estadoNovo();
let podeGuardar = true, sujo = false; // sujo: mudou algo que ainda não foi para o Google
try {
  const lido = JSON.parse(localStorage.getItem(CHAVE));
  if (lido?.v === 1) estado = { ...estado, ...lido, ajustes: { ...estado.ajustes, ...lido.ajustes } };
} catch { /* começa do zero */ }
function guardar() {
  estado.mod = Date.now();
  gravar();
  sujo = true;
  agendarNuvem();
}
function gravar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { podeGuardar = false; }
}
const som = (n) => tocar(n, estado.ajustes.som);

// ---------- conteúdo ----------
const carregadas = new Map();
async function carregarClasse(id) {
  if (!carregadas.has(id)) {
    const r = await fetch(`data/${id}.json`);
    if (!r.ok) throw new Error(id);
    carregadas.set(id, M.indexar(await r.json()));
  }
  return carregadas.get(id);
}
const daClasse = (id) => CLASSES.find((x) => x.id === id);
const nomeDa = (id) => daClasse(id).nome;
const simboloDe = (id, tam) => A.simbolo(daClasse(id), tam);
const todas = () => CLASSES.map((c) => carregadas.get(c.id)).filter(Boolean);
const atual = () => carregadas.get(estado.classe);

function pintar() {
  const c = CLASSES.find((x) => x.id === estado.classe);
  const s = document.documentElement.style;
  s.setProperty('--c', c.cor); s.setProperty('--cs', c.sombra); s.setProperty('--ct', c.escura ? '#35180C' : '#fff'); s.setProperty('--cl', c.escura ? '#6E5C00' : c.cor); s.setProperty('--cls', c.escura ? '#5a4b00' : c.sombra);
}

// ---------- moldura e navegação ----------
const ABAS = [['trilha', 'Trilha', 'trilha'], ['fogueira', 'Fogueira', 'fogo'], ['distintivos', 'Distintivos', 'escudo'], ['ajustes', 'Ajustes', 'engrenagem']];
let sessao = null;

function tela(html, { classe = '', aba = null } = {}) {
  V.calar();
  clearInterval(sessao?.relogio);
  app.className = classe;
  const n = aba === null ? 0 : M.vencidas(todas(), estado), c = atual(), i = c && M.noAtual(c, estado), feitos = c?.nos.filter((x) => estado.nos[x.id]).length;
  app.innerHTML = html + (classe.includes('t-capa') || (aba && aba !== 'trilha') || classe === 't-classes' ? botaoCheia('canto') : '') + (aba === null ? '' : `<nav aria-label="Principal"><img class="so-largo" src="img/logo.png" width="258" height="156" alt="Quiz de Classe"><button class="chapa so-largo ${daClasse(c.id).avancada ? 'av' : ''}" data-ir="classes" aria-label="${esc(c.nome)}: trocar de classe">${simboloDe(c.id)}<b>${esc(c.nome)}</b><small>${feitos} de ${c.nos.length} fases</small></button>${ABAS.map(([id, nome, ic]) => `<button data-ir="${id}" ${id === aba ? 'aria-current="page"' : ''}>${A.icone(ic, 32)}<span>${nome}</span>${id === 'fogueira' && n ? `<i class="pingo ${n > 99 ? 'longo' : ''}" aria-label="${n} para revisar">${n}</i>` : ''}</button>`).join('')}<div class="prox so-largo">${i < c.nos.length ? `<p>Próxima fase<b>${esc(c.nos[i].nome)}</b></p><button class="forte" data-acao="proxima">Jogar</button>` : `<p>Trilha completa!</p><button class="forte" data-acao="certificado" data-c="${c.id}">Certificado</button>`}</div></nav>`);
  scrollTo(0, 0);
}
const IR = { trilha: telaTrilha, fogueira: telaFogueira, distintivos: telaDistintivos, ajustes: telaAjustes, classes: telaClasses, instrutor: telaInstrutor };

// ---------- trilha ----------
const PE = 190; // espaço abaixo da primeira fase
function telaTrilha() {
  const c = atual(), i0 = M.noAtual(c, estado), fogo = M.fogueira(estado), cor = CLASSES.find((x) => x.id === estado.classe).cor;
  // cada trecho gasta dois passos a mais: um para a placa e um de respiro
  let k = 0;
  const trechos = c.trechos.map((t, ti) => {
    const passos = c.nos.filter((n) => n.trecho === ti).length + 2, inicio = k;
    k += passos;
    return { paisagem: t.paisagem, inicio, passos };
  });
  const total = k, altura = PE + total * A.PASSO + 450, yDe = (n) => altura - PE - n * A.PASSO;
  let i = 0;
  const secoes = c.trechos.map((t, ti) => {
    const { inicio } = trechos[ti];
    const botoes = c.nos.filter((n) => n.trecho === ti).map((n, j) => {
      const idx = i++, feito = estado.nos[n.id], vez = idx === i0, aberto = feito || vez || estado.ajustes.livre;
      const est = vez ? 'vez' : feito ? 'feito' : aberto ? 'aberto' : 'preso';
      const ic = !aberto ? 'cadeado' : n.tipo === 'desafio' ? 'relogio' : n.tipo === 'revisao' ? 'girar' : feito ? 'check' : 'estrela';
      const rotulo = `${n.nome}${feito ? ', concluída' : vez ? ', próxima fase' : aberto ? '' : ', bloqueada'}`;
      const x = A.xDe(inicio + 1 + j), y = yDe(inicio + 1 + j);
      const pedra = est === 'feito' ? '#fbba00' : est === 'preso' ? '#cfc6bb' : cor;
      return `${vez ? `<span class="guia" style="left:${x}px;top:${y}px">${A.tigre()}</span>` : ''}<button class="no ${est} ${n.tipo}" data-no="${idx}" style="left:${x}px;top:${y}px" aria-label="${esc(rotulo)}">${A.bloco(pedra, n.tipo === 'desafio', vez)}${A.icone(ic, 24)}</button>`;
    }).join('');
    return `<section aria-label="Trecho ${ti + 1}: ${esc(t.nome)}"><h2 class="placa" style="top:${yDe(inicio)}px"><small>${ti + 1}</small>${esc(t.nome)}</h2>${botoes}</section>`;
  }).join('');
  tela(`<header class="topo"><button class="chapa ${daClasse(c.id).avancada ? 'av' : ''}" data-ir="classes">${simboloDe(c.id)}<b>${esc(c.nome)}</b><small>trocar de classe</small></button><button class="ficha" data-ir="fogueira" aria-label="Fogueira: ${fogo.atual} dias seguidos">${A.icone('fogo', 24)}${fogo.atual}</button>${botaoCheia()}</header>
    <main class="trilha" style="height:${altura}px">${A.mundo(trechos, total, altura, yDe)}${secoes}${i0 >= c.nos.length ? `<p class="cume" style="top:${yDe(total) - 270}px">${simboloDe(c.id, 'm')}<span>Você chegou ao topo!</span><button class="forte" data-acao="certificado" data-c="${c.id}">Ver meu certificado</button></p>` : ''}</main>`, { classe: 't-trilha', aba: 'trilha' });
  A.animar($('.trilha'));
  const alvo = $('.no.vez') || $('.cume');
  scrollTo(0, alvo.getBoundingClientRect().top + scrollY - innerHeight * .55);
  if (podeAtalho() && !estado.viuAtalho && i0 > 0) { estado.viuAtalho = true; guardar(); sugerirAtalho(); }
}

function abrirNo(idx) {
  const c = atual(), n = c.nos[idx], i0 = M.noAtual(c, estado);
  const feito = estado.nos[n.id], livre = feito || idx === i0 || estado.ajustes.livre;
  const t = c.trechos[n.trecho];
  if (!livre) return dialogo(`<h2>Ainda não!</h2><p>Primeiro termine a fase <b>${esc(c.nos[i0].nome)}</b>. Um passo de cada vez.</p>`, [['Ir para a fase', () => abrirNo(i0)], ['Fechar']]);
  if (n.tipo === 'licao') {
    return dialogo(`<h2>${esc(n.licao.nome)}</h2><p class="assunto">${esc(assunto(n.licao))}</p><p>${n.licao.questoes.length} perguntas, sem relógio.${feito ? ' Você já passou por aqui: agora algumas voltam de um jeito diferente.' : ''}</p><p class="fonte">Requisito ${esc(n.licao.req)} do cartão</p>`, [[feito ? 'Treinar de novo' : 'Começar', () => semPendencia(() => comecarLicao(n))], ['Agora não']]);
  }
  if (n.tipo === 'revisao') {
    const qs = M.montarRevisao(c, n.trecho, n.ate, estado);
    if (!qs.length) return dialogo('<h2>Nada para revisar ainda</h2><p>Faça uma lição primeiro.</p>', [['Fechar']]);
    return dialogo(`<h2>${n.nome}</h2><p>${qs.length} ${qs.length === 1 ? 'pergunta' : 'perguntas'} só das lições deste grupo, para chegar forte ao desafio. Sem relógio.</p>`, [['Revisar', () => semPendencia(() => comecar({ no: n, questoes: qs, titulo: n.nome }))], ['Agora não']]);
  }
  const rec = estado.rec[n.id];
  dialogo(`<div class="dist-g">${A.distintivo(t.icone, n.trecho, true)}</div><h2>Desafio do relógio</h2><p>${M.TOTAL_DESAFIO} perguntas deste grupo contra o tempo. Acerte ${M.MINIMO_DESAFIO} para ganhar o distintivo <b>${esc(t.distintivo)}</b>.</p><p>${rec ? `Seu recorde: <b>${mmss(rec)}</b>. Consegue ser mais rápido?` : 'Se não der, você não perde nada: treina e tenta de novo.'}</p>`, [['Valendo!', () => semPendencia(() => comecarDesafio(n))], ['Vou treinar mais']]);
}

// o que ficou na janela fechada não pode disputar as escolhas com a tela de ajustes
caixa.addEventListener('close', () => { if (!caixa.open) caixa.innerHTML = ''; });
function dialogo(html, botoes) {
  caixa.className = '';
  caixa.innerHTML = `<div>${html}<div class="op">${botoes.map(([r], i) => `<button data-b="${i}" class="${i ? 'leve' : 'forte'}">${esc(r)}</button>`).join('')}</div></div>`;
  caixa.onclick = (e) => {
    const b = e.target.closest('[data-b]');
    if (b) { caixa.close(); botoes[b.dataset.b][1]?.(); } else if (e.target === caixa) caixa.close();
  };
  if (!caixa.open) caixa.showModal();
}

// ---------- sessão de perguntas ----------
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function comecarLicao(n) {
  const { aquecer, questoes } = M.montarLicao(atual(), n.licao, estado);
  const aula = n.licao.aula.map((c) => ({ tipo: 'aula', ...c }));
  if (n.licao.abre) aula.unshift({ tipo: 'aula', etq: 'Antes de começar', t: n.licao.nome, x: n.licao.abre });
  comecar({ no: n, titulo: n.licao.nome, questoes: [...aquecer, ...aula, ...questoes] });
}
function comecarDesafio(n) {
  const questoes = M.montarDesafio(atual(), n.trecho, estado);
  comecar({ no: n, titulo: 'Desafio', questoes, tempo: M.tempoDesafio(questoes, estado.ajustes.calmo) });
}

// quem fechou o jogo no meio corrige o que faltou antes de seguir
function corrigir(aoFim) {
  const questoes = M.montarCorrecao(todas(), estado);
  if (!questoes.length) return aoFim();
  comecar({ no: null, ondeFoi: sessao?.no || sessao?.ondeFoi, questoes, titulo: 'Correção', aoFim });
}
function semPendencia(faz) {
  const n = M.montarCorrecao(todas(), estado).length;
  if (!n) return faz();
  dialogo(`<h2>Primeiro, a correção</h2><p>${n === 1 ? 'Ficou 1 resposta' : `Ficaram ${n} respostas`} para corrigir da última vez. É rapidinho!</p>`, [['Corrigir agora', () => corrigir(faz)]]);
}
const assunto = (l) => l.ctx || l.fonte;

function comecar(s) {
  clearInterval(sessao?.relogio);
  const fila = [...s.questoes];
  sessao = { ...s, fila, total: fila.length, feitas: 0, primeiras: 0, perguntas: fila.filter((q) => q.tipo !== 'aula').length, errou: new Set(), seguidas: estado.combo.n, melhor: 0, gasto: 0, vez: 0 };
  if (s.tempo) {
    sessao.inicio = performance.now();
    let antes = sessao.inicio;
    const passo = () => {
      const agora = performance.now();
      if (V.falando() || sessao.lendo || caixa.matches('.regular[open]')) sessao.inicio += agora - antes; // ouvir a pergunta ou mexer no som não gasta o relógio
      antes = agora;
      sessao.gasto = (agora - sessao.inicio) / 1000;
      const falta = Math.max(0, sessao.tempo - sessao.gasto), e = $('.relogio');
      if (e) { e.lastChild.textContent = mmss(Math.ceil(falta)); e.classList.toggle('pouco', falta <= 15); }
      if (falta <= 0) fimDesafio(true);
    };
    proxima();
    sessao.relogio = setInterval(passo, 250);
    passo();
  } else proxima();
}

// a paisagem do mapa onde a fase está; revisão e correção solta ficam no acampamento, à noite
const lugarDe = (s) => { const n = s.no || s.ondeFoi; return n ? atual().trechos[n.trecho].paisagem : 'noite'; };
function proxima() {
  V.calar();
  const s = sessao, q = s.fila[0];
  if (!q) return s.tempo ? fimDesafio(false) : s.aoFim ? s.aoFim() : fimSessao();
  if (q.volta && !s.avisou) {
    s.avisou = true;
    const n = s.fila.length;
    s.fila.unshift({ tipo: 'aviso', t: 'Hora de corrigir', x: `${n === 1 ? 'Falta 1 resposta' : `Faltam ${n} respostas`} para acertar. Leia com calma: agora você já viu a explicação.` });
    return proxima();
  }
  const pct = Math.round((s.feitas / s.total) * 100);
  const p = lugarDe(s);
  app.className = `t-sessao ${s.tempo ? 'desafio' : ''}`;
  if (app.dataset.p !== p || !$('.mesa')) { app.innerHTML = `${A.cenario(p)}<div class="mesa"></div>`; app.dataset.p = p; }
  $('.mesa').innerHTML = `<header class="s-topo"><button class="x" data-sair aria-label="Sair da fase">×</button><div class="pg" role="progressbar" aria-label="Progresso" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>${s.tempo ? `<b class="relogio">${A.icone('relogio', 24)}<span>${mmss(s.tempo - s.gasto)}</span></b>` : ''}<b class="combo" data-g="${M.combo(s.seguidas).grau}" ${s.seguidas > 1 ? '' : 'hidden'}>${s.seguidas > 1 ? placar(s.seguidas) : ''}</b><button class="cheia" data-ajustar aria-label="Som e música">${A.icone('engrenagem', 24)}</button>${botaoCheia()}</header><main class="q">${q.tipo === 'aula' || q.tipo === 'aviso' ? cartao(q) : pergunta(q)}</main><div class="retorno" aria-live="polite"></div>`;
  s.travado = s.lendo = false;
  scrollTo(0, 0);
  const h = $('.q h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

const referencia = (q) => q.nvi ? `${esc(q.t || q.fonte)}, NVI` : '';
const placar = (n) => `${A.icone('fogo', 24)}<span aria-label="Combo de ${n} acertos">x${n}</span>`;
const ouvir = (oque) => `<button class="ouvir" data-ouvir="${oque}" aria-label="${oque === 'r' ? 'Ouvir a explicação' : 'Ouvir a pergunta'}">${A.icone('som', 28)}</button>`;
const placaAssunto = (texto) => `<p class="assunto placa-a">${esc(texto)}</p>`;
const cartao = (c) => `${c.tipo === 'aviso' ? '' : placaAssunto(assunto(sessao.no.licao))}<div class="fala alto"><div class="balao"><p class="etq">${c.tipo === 'aviso' ? 'Quase lá' : c.etq || (c.nvi ? 'Versículo' : 'Para aprender')}</p>${ouvir('q')}<h1>${esc(c.t)}</h1><p>${c.nvi ? '“' : ''}${esc(c.x)}${c.nvi ? '”' : ''}</p>${c.nvi ? `<p class="fonte">${referencia(c)}</p>` : ''}</div>${A.tigre(true, 'm')}</div><button class="forte fim" data-segue>${c.tipo === 'aviso' ? 'Corrigir' : 'Entendi'}</button>`;

const INSTR = { ord: 'Arraste ou toque para pôr em ordem', par: 'Toque em um item e depois no par dele', pistas: 'Quem é? Peça mais pistas se precisar', vf: 'Certo ou errado?' };
function pergunta(q) {
  const etq = q.aquecimento ? 'Para não esquecer' : q.volta ? 'Corrija sua resposta' : INSTR[q.tipo] || 'Escolha a resposta';
  let corpo = '';
  const ops = (lista) => `<div class="op">${M.embaralhar(lista).map((o) => `<button data-r="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
  if (q.tipo === 'mc') corpo = ops([q.certa, ...q.erradas]);
  if (q.tipo === 'vf') corpo = `${q.resposta ? `<p class="disse">Resposta: <b>${esc(q.resposta)}</b></p>` : ''}<div class="op dois"><button data-vf="1">Certo</button><button data-vf="">Errado</button></div>`;
  if (q.tipo === 'pistas') { q.abertas = 1; corpo = `<ol class="pistas"><li>${esc(q.pistas[0])}</li></ol><button class="leve mais" data-pista>Mais uma pista</button>${ops([q.certa, ...q.erradas])}`; }
  if (q.tipo === 'ord') { q.ordem = []; corpo = `<ol class="casas">${q.itens.map(() => '<li></li>').join('')}</ol><div class="banco">${mexer(q.itens).map((o) => `<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><button class="forte" data-conferir disabled>Conferir</button>`; }
  if (q.tipo === 'par') { q.falhas = 0; q.feitos = 0; corpo = `<div class="pares"><div>${M.embaralhar(q.pares).map((p) => `<button data-e="${esc(p[0])}" aria-pressed="false">${esc(p[0])}</button>`).join('')}</div><div>${M.embaralhar(q.pares).map((p) => `<button data-d="${esc(p[1])}">${esc(p[1])}</button>`).join('')}</div></div>`; }
  const enun = `<div class="fala ${q.tipo === 'par' || q.tipo === 'ord' || q.p.length > 95 ? 'menor' : ''}">${A.tigre()}<div class="balao"><p class="etq">${etq}</p>${ouvir('q')}<h1>${esc(q.p).replace('____', '<span class="lacuna"><span class="so-leitor">lacuna</span></span>')}</h1></div></div>`;
  return `${q.tipo === 'pistas' ? '' : placaAssunto(assunto(q.licao))}${enun}${corpo}`;
}
// nunca entregar a sequência já pronta
const mexer = (itens) => { let r; do r = M.embaralhar(itens); while (r.every((x, i) => x === itens[i])); return r; };

function responder(certo, detalhe = '') {
  const s = sessao;
  if (s.travado) return;
  V.calar();
  s.travado = true;
  const q = s.fila.shift(), vez = ++s.vez;
  if (!q.volta) { M.registrar(estado, q.id, certo); if (certo) s.primeiras++; else s.errou.add(q.id); }
  M.anotarErro(estado, q.id, certo);
  s.seguidas = M.contarCombo(estado, certo);
  s.melhor = Math.max(s.melhor, s.seguidas);
  if (certo || s.tempo) s.feitas++;
  else {
    // o erro volta no fim da fase, quantas vezes for preciso, até a resposta certa
    s.fila.push({ ...todas().map((c) => c.q.get(q.id)).find(Boolean), volta: true });
  }
  guardar();
  const cb = M.combo(s.seguidas), festa = certo && cb.festa;
  // o acerto sobe um degrau da escala a cada resposta seguida
  tocar(certo ? 'certo' : 'errado', estado.ajustes.som, certo ? [0, 0, 2, 4, 5, 7, 9, 11, 12][Math.min(s.seguidas, 8)] : 0);
  if (festa) setTimeout(() => tocar('combo', estado.ajustes.som, [-4, -2, 0, 2, 4, 7][cb.grau - 1]), 260); // cada degrau, um pouco mais agudo
  const pl = $('.combo'); pl.hidden = s.seguidas < 2; pl.innerHTML = s.seguidas > 1 ? placar(s.seguidas) : ''; pl.dataset.g = cb.grau;
  const tg = $('.q .tigre'); if (tg) { tg.outerHTML = A.tigre(certo); $('.q .tigre').classList.add(certo ? 'pula' : 'pensa'); }
  app.querySelectorAll('.q button').forEach((b) => { b.disabled = true; });
  $('.q .ouvir')?.remove();
  const i = $('.pg i'); i.style.width = `${(s.feitas / s.total) * 100}%`;
  const frase = certo ? (festa ? cb.nome : ['Isso aí!', 'Muito bem!', 'Boa!', 'Certinho!'][s.feitas % 4]) : s.tempo ? 'Quase!' : 'Quase! Você corrige no fim.';
  $('.retorno').innerHTML = `<div class="${certo ? 'bom' : 'ruim'}">${festa ? `<p class="combao g${cb.grau}">${A.estouro(6 + cb.grau * 4)}<b>Combo x${s.seguidas}</b></p>` : ''}${s.tempo ? '' : ouvir('r')}<h2>${frase}</h2>${detalhe ? `<p>${detalhe}</p>` : ''}${s.tempo ? '' : `<p>${esc(q.exp)}</p><p class="fonte">${esc(q.fonte)}${q.nvi ? ', NVI' : ''}</p>`}${s.tempo ? '' : '<button class="forte" data-segue>Continuar</button>'}</div>`;
  $('.retorno [data-segue]')?.focus({ preventScroll: true });
  // no desafio a próxima pergunta vem sozinha; no erro o relógio espera a leitura da resposta certa
  s.lendo = s.tempo && !certo;
  if (s.tempo) setTimeout(() => { if (sessao === s && !s.fim && s.travado && s.vez === vez) proxima(); }, !certo ? (estado.ajustes.calmo ? 4500 : 2800) : festa ? 1000 : 650);
}

const marcar = (sel, certa) => app.querySelectorAll(sel).forEach((b) => { if (Object.values(b.dataset)[0] === certa) b.classList.add('ok'); });

// lê na ordem em que está na tela, e acende o que está lendo
function lerTela(b) {
  const t = (e) => [e, e.textContent], todos = (sel) => [...app.querySelectorAll(sel)].map(t);
  let partes;
  if (b.dataset.ouvir === 'r') partes = todos('.retorno h2,.retorno p:not(.fonte):not(.combao)');
  else {
    const h = $('.q h1'), l = $('.lacuna', h), op = todos('.op [data-r]');
    partes = [[h, l ? h.textContent.replace('lacuna', ' … espaço em branco … ') : h.textContent], ...todos('.fala.alto .balao>p:not([class]),.disse,.pistas li')];
    if (op.length) partes.push(...op.map(([e, x], i) => [e, `${['Primeira', 'Segunda', 'Terceira', 'Quarta'][i]} opção: ${x}`]));
    if ($('[data-vf]')) partes.push([null, 'Certo, ou errado?']);
    partes.push(...todos('.casas [data-tirar],.banco [data-o]'));
    const d = todos('.pares [data-d]');
    if (d.length) partes.push(...todos('.pares [data-e]'), [null, 'Combina com:'], ...d);
  }
  V.ler(partes, () => dialogo('<h2>Não consegui ler</h2><p>Este aparelho não tem uma voz em português pronta. Um adulto pode instalar nas configurações do aparelho, em “Conversão de texto em voz”.</p>', [['Entendi']]));
}

function cliqueSessao(b) {
  if ('ouvir' in b.dataset) return lerTela(b);
  if ('ajustar' in b.dataset) return regular();
  const s = sessao, q = s.fila[0], d = b.dataset;
  // quem saiu da Fogueira para revisar volta para ela
  const volta = s?.daFogueira ? telaFogueira : telaTrilha, resto = s?.daFogueira ? 'e as outras perguntas esperam você na Fogueira' : 'mas a fase recomeça depois';
  if ('sair' in d && estado.pend.length) {
    const n = estado.pend.length;
    if (s.aoFim) return dialogo(`<h2>Quase lá!</h2><p>${n === 1 ? 'Falta corrigir 1 resposta' : `Faltam corrigir ${n} respostas`}. Depois você pode sair.</p>`, [['Continuar corrigindo']]);
    return dialogo(`<h2>Antes de sair</h2><p>${n === 1 ? 'Corrija 1 resposta' : `Corrija ${n} respostas`} e pronto. O que você já fez fica guardado, ${resto}.</p>`, [['Corrigir e sair', () => { s.fim = true; clearInterval(s.relogio); corrigir(volta); }], ['Continuar jogando']]);
  }
  if ('sair' in d) return dialogo(`<h2>Sair agora?</h2><p>O que você já respondeu fica guardado, ${resto}.</p>`, [['Continuar jogando'], ['Sair', () => { s.fim = true; clearInterval(s.relogio); guardar(); volta(); }]]);
  if ('segue' in d) { if (!s.travado) { s.fila.shift(); s.feitas++; } return proxima(); }
  if (s.travado) return;
  if ('pista' in d) {
    $('.pistas').insertAdjacentHTML('beforeend', `<li>${esc(q.pistas[q.abertas++])}</li>`);
    if (q.abertas >= q.pistas.length) b.remove();
    return;
  }
  if ('r' in d) {
    const ok = d.r === q.certa;
    b.classList.add(ok ? 'ok' : 'mal'); if (!ok) marcar('[data-r]', q.certa);
    return responder(ok, ok ? '' : `A resposta é <b>${esc(q.certa)}</b>.`);
  }
  if ('vf' in d) {
    const ok = !!d.vf === q.certa;
    b.classList.add(ok ? 'ok' : 'mal');
    return responder(ok, ok ? '' : q.correta ? `A resposta é <b>${esc(q.correta)}</b>.` : `Essa frase está <b>${q.certa ? 'certa' : 'errada'}</b>.`);
  }
  if ('o' in d) { q.ordem = M.encaixar(q.ordem, d.o, q.ordem.length); return casas(q); }
  if ('tirar' in d) { q.ordem = M.encaixar(q.ordem, d.tirar, null); return casas(q); }
  if ('conferir' in d) {
    const ok = q.ordem.every((o, i) => o === q.itens[i]);
    [...$('.casas').children].forEach((li, i) => li.classList.add(q.ordem[i] === q.itens[i] ? 'ok' : 'mal'));
    return responder(ok, ok ? '' : `A ordem é: ${q.itens.map((x) => `<b>${esc(x)}</b>`).join(' → ')}.`);
  }
  if ('e' in d || 'd' in d) {
    if ('e' in d) { q.sel = d.e; } else { q.selD = d.d; }
    app.querySelectorAll('.pares button').forEach((x) => { x.classList.remove('mal'); const sim = x.dataset.e === q.sel && 'e' in x.dataset || x.dataset.d === q.selD && 'd' in x.dataset; x.setAttribute('aria-pressed', !!sim); });
    if (q.sel === undefined || q.selD === undefined) return;
    const dois = [...app.querySelectorAll('.pares [aria-pressed=true]')];
    const ok = q.pares.some(([a, c]) => a === q.sel && c === q.selD);
    q.sel = q.selD = undefined;
    dois.forEach((x) => { x.setAttribute('aria-pressed', false); x.classList.add(ok ? 'ok' : 'mal'); if (ok) x.disabled = true; });
    if (ok) { if (++q.feitos === q.pares.length) responder(q.falhas <= 1, q.falhas > 1 ? 'Vale treinar esses pares mais uma vez.' : ''); else som('tique'); } else q.falhas++;
  }
}
function casas(q) {
  [...$('.casas').children].forEach((li, i) => { li.innerHTML = q.ordem[i] === undefined ? '' : `<button data-tirar="${esc(q.ordem[i])}" aria-label="${i + 1}: ${esc(q.ordem[i])}. Toque para tirar, setas para mover">${esc(q.ordem[i])}</button>`; });
  app.querySelectorAll('[data-o]').forEach((x) => { x.disabled = q.ordem.includes(x.dataset.o); });
  $('[data-conferir]').disabled = q.ordem.length < q.itens.length;
}

// ---------- arrastar as frases: do banco para a lista, dentro da lista ou de volta ----------
let arrasto = null, soltou = 0;
const linhaDe = (y) => { // em que lugar da lista o dedo está
  const lis = [...$('.casas').children];
  const i = lis.findIndex((li) => { const r = li.getBoundingClientRect(); return y < r.top + r.height / 2; });
  return i < 0 ? lis.length : i;
};
function moverArrasto(x, y) {
  const a = arrasto, r = $('.casas').getBoundingClientRect();
  a.x = x; a.y = y;
  a.copia.style.transform = `translate(${x - a.dx}px,${y - a.dy}px)`;
  const dentro = y > r.top - 30 && y < r.bottom + 30;
  a.lugar = dentro ? Math.min(linhaDe(y), a.q.ordem.length) : null;
  [...$('.casas').children].forEach((li, i) => { li.classList.toggle('aqui', a.lugar === i); li.classList.toggle('abaixo', a.lugar === i + 1 && i === a.q.itens.length - 1); });
}
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-o],[data-tirar]'), q = sessao?.fila[0];
  if (!b || b.disabled || q?.tipo !== 'ord' || sessao.travado || e.button || arrasto) return;
  const r = b.getBoundingClientRect();
  arrasto = { id: e.pointerId, b, q, item: b.dataset.o ?? b.dataset.tirar, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width };
});
document.addEventListener('pointermove', (e) => {
  const a = arrasto;
  if (!a || e.pointerId !== a.id) return;
  if (!a.copia) {
    if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 8) return;
    a.copia = document.createElement('div');
    a.copia.className = 'arrastando'; a.copia.textContent = a.item; a.copia.style.width = `${a.w}px`;
    document.body.append(a.copia); a.b.classList.add('sai');
    // perto da borda, a tela rola sozinha
    a.rola = setInterval(() => {
      const passo = a.y < 110 ? -9 : a.y > innerHeight - 70 ? 9 : 0;
      if (passo) { scrollBy(0, passo); moverArrasto(a.x, a.y); }
    }, 16);
  }
  moverArrasto(e.clientX, e.clientY);
});
function largar(e) {
  const a = arrasto;
  if (!a || e.pointerId !== a.id) return;
  arrasto = null;
  if (!a.copia) return;
  clearInterval(a.rola); a.copia.remove(); a.b.classList.remove('sai'); soltou = Date.now();
  if (!$('.casas') || sessao?.fila[0] !== a.q || sessao.travado) return;
  [...$('.casas').children].forEach((li) => li.classList.remove('aqui', 'abaixo'));
  if (e.type === 'pointerup') { a.q.ordem = M.encaixar(a.q.ordem, a.item, a.lugar); casas(a.q); som('tique'); }
}
document.addEventListener('pointerup', largar);
document.addEventListener('pointercancel', largar);
document.addEventListener('keydown', (e) => {
  const item = document.activeElement?.dataset?.tirar, q = sessao?.fila[0];
  if (item === undefined || !['ArrowUp', 'ArrowDown'].includes(e.key) || sessao.travado) return;
  e.preventDefault();
  const i = q.ordem.indexOf(item), j = e.key === 'ArrowUp' ? i - 1 : i + 2;
  if (j < 0 || j > q.ordem.length) return;
  q.ordem = M.encaixar(q.ordem, item, j); casas(q);
  [...app.querySelectorAll('[data-tirar]')].find((x) => x.dataset.tirar === item)?.focus();
});

// ---------- fim de fase ----------
function concluir() {
  M.marcarDia(estado);
  if (sessao.no) estado.nos[sessao.no.id] ||= Date.now();
  guardar();
  sincronizar();
}
function fimSessao() {
  const s = sessao, primeiroDoDia = !M.fogueira(estado).hoje;
  concluir();
  som('fim');
  const f = M.fogueira(estado), tudo = s.errou.size === 0;
  const depois = s.depois, faltam = s.daFogueira ? M.vencidas(todas(), estado) : 0;
  const restam = !s.daFogueira ? '' : `<p class="restam">${!faltam ? 'Tudo em dia! Você revisou todas as perguntas de hoje.' : `${faltam === 1 ? 'Ainda falta <b>1 pergunta</b>' : `Ainda faltam <b>${faltam} perguntas</b>`} para revisar hoje.`}</p>`;
  const botoes = s.daFogueira
    ? `${faltam ? '<button class="forte" data-acao="diaria">Continuar a revisão</button>' : ''}<button class="${faltam ? 'leve' : 'forte'}" data-acao="fogueira">Voltar à fogueira</button>${botaoNuvem()}`
    : `<button class="forte" data-acao="${depois ? 'depois' : 'trilha'}">${depois ? 'Tentar o desafio de novo' : 'Continuar'}</button>${botaoNuvem()}${depois ? '<button class="leve" data-acao="trilha">Voltar à trilha</button>' : botaoCert(s)}`;
  tela(`${A.cenario(lugarDe(s))}<main class="vitoria simples">${A.tigre(true, 'g')}<div class="quadro"><h1>${tudo ? 'Sem errar nenhuma!' : s.daFogueira ? 'Revisão concluída!' : 'Fase concluída!'}</h1><p>Você acertou <b>${s.primeiras} de ${s.perguntas}</b> logo na primeira${s.errou.size ? ' e corrigiu todas as outras' : ''}.</p>${s.melhor > 2 ? `<div class="mini-fogo">${A.icone('estrela', 32)}<b>${s.melhor === s.seguidas ? `Combo x${s.melhor}, e continua!` : `Melhor combo: x${s.melhor}`}</b></div>` : ''}${s.errou.size ? '<p>As que escaparam voltam amanhã na revisão.</p>' : ''}${primeiroDoDia ? `<div class="mini-fogo">${A.icone('fogo', 32)}<b>${f.atual} ${f.atual === 1 ? 'dia' : 'dias'} de fogueira</b></div>` : ''}${restam}<div class="op">${botoes}</div></div></main>`, { classe: 't-vitoria t-fim' });
}
const botaoCert = (s) => (s.no && C.completa(atual(), estado) ? `<button class="leve" data-acao="certificado" data-c="${atual().id}">Ver meu certificado</button>` : '');

function fimDesafio(acabouTempo) {
  const s = sessao, n = s.no, t = atual().trechos[n.trecho];
  if (s.fim) return;
  s.fim = true;
  clearInterval(s.relogio);
  if (caixa.open) caixa.close();
  if (s.primeiras < M.MINIMO_DESAFIO) {
    M.marcarDia(estado); guardar();
    const fracas = [...new Set([...s.errou, ...s.fila.map((q) => q.id)])];
    s.fracas = fracas;
    return tela(`${A.cenario(lugarDe(s))}<main class="vitoria simples">${A.tigre(false, 'm')}<div class="quadro"><h1>${acabouTempo ? 'O tempo acabou!' : s.primeiras >= 6 ? 'Foi por pouco!' : 'Ainda dá!'}</h1><p>Você acertou <b>${s.primeiras}</b>. O distintivo pede ${M.MINIMO_DESAFIO}.</p><p>Você não perdeu nada. Os melhores trilheiros treinam o trecho difícil e voltam.</p><div class="op"><button class="forte" data-acao="fracas">${s.errou.size ? 'Corrigir e treinar' : 'Treinar o que faltou'}</button>${s.errou.size ? '' : '<button class="leve" data-acao="repetir">Tentar de novo já</button><button class="leve" data-acao="trilha">Voltar à trilha</button>'}</div></div></main>`, { classe: 't-vitoria t-fim' });
  }
  const antes = estado.rec[n.id], tempo = Math.max(1, Math.round(s.gasto)), recorde = !antes || tempo < antes, novo = !estado.dist[n.id];
  if (recorde) estado.rec[n.id] = tempo;
  estado.dist[n.id] ||= M.hoje();
  concluir();
  som('festa');
  const topo = M.noAtual(atual(), estado) >= atual().nos.length;
  tela(`<main class="vitoria grande">${A.listras}${confete()}<div class="festa">${A.tigre(true, 'g')}</div><h1>${novo ? 'Que garra!' : recorde ? 'Novo recorde!' : 'Venceu de novo!'}</h1><p>Você venceu o desafio de <b>${esc(t.nome)}</b> com ${s.primeiras} acertos.</p><div class="tempo">${mmss(tempo)}</div><p>${antes ? (recorde ? `Seu recorde anterior era ${mmss(antes)}` : `Seu recorde continua ${mmss(antes)}`) : 'Este é o seu primeiro recorde'}</p>${novo ? `<div class="premio" hidden>${A.distintivo(t.icone, n.trecho)}<b>${esc(t.distintivo)}</b></div>` : ''}<div class="op"><button class="forte" data-acao="${novo ? 'colar' : 'trilha'}">${novo ? 'Colar meu distintivo' : seguir()}</button>${botaoCert(s)}${botaoNuvem()}</div>${topo ? '<p class="aviso">Você terminou toda a trilha desta classe! Agora mostre ao seu instrutor as atividades práticas do cartão.</p>' : ''}</main>`, { classe: 't-vitoria chao-ouro' });
}
const seguir = () => (estado.pend.length ? 'Corrigir e continuar' : 'Continuar');
const confete = () => `<div class="confete" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#fff', '#35180C', '#c9102f', '#0a4da3', '#1c8a3c'][i % 5]};animation-delay:${(i % 9) * .16}s;animation-duration:${2.4 + (i % 5) * .35}s"></i>`).join('')}</div>`;

const ACOES = {
  certificado: (b) => telaCertificado(b.dataset.c),
  conferir: () => telaConferir(),
  copiarlink: async (b) => {
    try { await navigator.clipboard.writeText(b.dataset.link); b.textContent = 'Link copiado'; } catch { dialogo(`<h2>Link do certificado</h2><p class="confere">${esc(b.dataset.link)}</p><p>Segure o texto para copiar.</p>`, [['Fechar']]); }
  },
  compartilhar: () => navigator.share({ files: [imagem.arquivo] }).catch(() => {}),
  atalho: () => sugerirAtalho(),
  trilha: () => corrigir(telaTrilha),
  repetir: () => comecarDesafio(sessao.no),
  depois: () => comecarDesafio(sessao.depois),
  fracas: () => {
    const n = sessao.no, qs = sessao.fracas.map((id) => todas().map((c) => c.q.get(id)).find(Boolean));
    comecar({ no: null, ondeFoi: n, questoes: qs, titulo: 'Treino', depois: n });
  },
  colar: (b) => {
    const p = $('.premio'); p.hidden = false; som('certo');
    b.textContent = seguir(); b.dataset.acao = 'trilha';
    p.scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
  treinar: (b) => semPendencia(() => {
    const alvo = todas().flatMap((c) => M.paraReforcar(c, estado)).find((x) => x.licao.id === b.dataset.licao);
    if (!alvo) return telaInstrutor();
    comecar({ no: null, questoes: alvo.questoes.slice(0, 10), titulo: 'Treino' });
  }),
  desligarnuvem: () => dialogo('<h2>Desligar o backup?</h2><p>O jogo para de salvar no Google neste aparelho. O progresso daqui e a cópia que já está no Google continuam guardados.</p>', [['Manter ligado'], ['Desligar', () => { desligarNuvem(); gravar(); telaAjustes(); }]]),
  proxima: () => abrirNo(M.noAtual(atual(), estado)),
  ampliar: () => { dialogo(`<div class="moldura"><img src="${imagem.url}" alt="${esc($('.diploma img').alt)}"></div>`, [['Fechar']]); caixa.classList.add('ampliado'); },
  diaria: () => semPendencia(() => comecar({ no: null, questoes: M.montarDiaria(todas(), estado), titulo: 'Revisão do dia', daFogueira: true })),
  fogueira: () => corrigir(telaFogueira),
};

// ---------- fogueira ----------
function telaFogueira() {
  const f = M.fogueira(estado), n = M.vencidas(todas(), estado), dia = M.hoje();
  const semana = Array.from({ length: 7 }, (_, i) => dia - 6 + i);
  const letra = (d) => 'DSTQQSS'[(d + 4) % 7];
  const vistas = Object.keys(estado.itens).length;
  tela(`<main class="fogueira">${A.cenaFogueira(f.atual, f.hoje)}<h1>${f.atual ? `${f.atual} ${f.atual === 1 ? 'dia' : 'dias'} de fogueira` : f.total ? 'A brasa ainda está quente' : 'Acenda sua fogueira'}</h1>
    <p>${f.hoje ? 'Fogueira acesa hoje. Ela cresce a cada dia seguido de estudo.' : f.atual ? 'Faça uma fase hoje para ela continuar crescendo.' : f.total ? 'Uma fase hoje e o fogo volta. O que você aprendeu continua com você.' : 'Complete uma fase e o fogo começa.'}</p>
    <div class="semana">${semana.map((d) => `<span class="${estado.dias.includes(d) ? 'sim' : ''}">${letra(d)}${A.icone('fogo', 24)}</span>`).join('')}</div>
    <section class="painel"><h2>Revisão do dia</h2><p>${!vistas ? 'Quando você fizer a primeira lição, as revisões aparecem aqui.' : n ? `${n} ${n === 1 ? 'pergunta pediu' : 'perguntas pediram'} para voltar hoje.` : 'Tudo em dia! Se quiser, dá para treinar mais um pouco.'}</p>${vistas ? `<button class="forte" data-acao="diaria">${n ? 'Revisar agora' : 'Treinar mais'}</button>` : ''}</section>
    <section class="painel recordes"><h2>Seus recordes</h2><dl><div><dt>Maior fogueira</dt><dd>${f.maior} ${f.maior === 1 ? 'dia' : 'dias'}</dd></div><div><dt>Combo agora</dt><dd>${estado.combo.n}</dd></div><div><dt>Maior combo</dt><dd>${estado.seq}</dd></div><div><dt>Dias de estudo</dt><dd>${f.total}</dd></div></dl></section></main>`, { classe: 't-fogueira ceu-noite', aba: 'fogueira' });
}

// ---------- distintivos ----------
function telaDistintivos() {
  const blocos = todas().map((c) => {
    const ids = [...c.q.keys()], dom = ids.filter((id) => M.dominado(estado.itens[id])).length;
    return `<section class="painel ${c.id === estado.classe ? 'minha' : ''}"><h2 class="com-simbolo">${simboloDe(c.id)}${esc(c.nome)}</h2><p>${dom} de ${ids.length} perguntas dominadas</p><div class="barra"><i style="width:${(dom / ids.length) * 100}%"></i></div><ul class="grade">${c.trechos.map((t, i) => {
      const id = `${c.id}/${t.id}/desafio`, tem = estado.dist[id];
      return `<li>${A.distintivo(t.icone, i, !!tem)}<b>${esc(t.distintivo)}</b><small>${tem ? `Recorde ${mmss(estado.rec[id])}` : esc(t.nome)}</small></li>`;
    }).join('')}</ul></section>`;
  }).join('');
  tela(`<main class="album"><h1>Distintivos</h1>${painelCertificados()}${blocos}<p class="nota">Dominar é acertar a mesma pergunta em dois dias diferentes.</p></main>`, { classe: 't-album', aba: 'distintivos' });
}

// ---------- certificados ----------
function painelCertificados() {
  const prontos = todas().filter((c) => C.temDireito(c, estado));
  return `<section class="painel certs"><h2>Certificados</h2>${prontos.length ? prontos.map((c) => `<button class="forte com-simbolo" data-acao="certificado" data-c="${c.id}">${simboloDe(c.id)}<span>${esc(c.nome)}</span></button>`).join('') : '<p>Termine todas as fases de uma classe para ganhar o certificado dela.</p>'}<button class="leve" data-acao="conferir">Conferir um certificado</button></section>`;
}
const campo = (id, rotulo, max, extra = '') => `<label class="campo"><b>${rotulo}</b><input name="${id}" maxlength="${max}" autocomplete="off" required ${extra}></label>`;
let imagem = null;
async function telaCertificado(id) {
  const c = carregadas.get(id);
  if (!c || !C.temDireito(c, estado)) return telaDistintivos();
  if (!estado.cert) {
    return tela(`<main class="ajustes"><button class="leve" data-ir="distintivos">Voltar</button><h1>Seu certificado</h1><form class="painel" data-form="emitir" data-c="${id}"><h2>${esc(c.nome)}</h2><p>Escreva como deve aparecer no certificado. Peça para um adulto conferir: <b>depois de confirmar, o nome e o clube não mudam mais</b>, em nenhuma classe.</p>${campo('nome', 'Nome completo', 60)}${campo('clube', 'Clube', 50)}<p class="aviso" role="status"></p><button class="forte">Continuar</button><p class="fonte">Fica guardado neste aparelho${B.configurado() ? ' e no backup do Google, se estiver ligado' : ''}. Quem fez o jogo não recebe nada.</p></form></main>`, { classe: 't-ajustes', aba: 'distintivos' });
  }
  const { nome, clube } = C.emitir(estado, c), data = estado.cert.datas[id];
  guardar(); sincronizar();
  const cod = await C.codigo(nome, clube, id), link = await C.endereco({ nome, clube, data, cod, classe: daClasse(id) });
  tela(`<main class="ajustes cert"><button class="leve" data-ir="distintivos">Voltar</button><h1>Certificado</h1><div class="moldura"><div class="diploma" role="status">Desenhando...</div></div><div class="op"></div><section class="painel"><div><h2>${esc(c.nome)}</h2><p>${esc(nome)}<br>${esc(clube)}</p><p class="cod">${cod}</p><p>O código é sempre o mesmo para este nome, clube e classe.</p></div><div><h2>Conferência</h2><p>O QR code e este link abrem a conferência com os dados preenchidos.</p><a class="leve" href="${link.slice(link.indexOf('#'))}">Testar o link</a><button class="leve" data-acao="copiarlink" data-link="${link}">Copiar link</button><p class="fonte">A imagem, o QR code e o link mostram seu nome e seu clube: peça a um adulto antes de postar.</p></div></section></main>`, { classe: 't-ajustes', aba: 'distintivos' });
  const quadro = $('.diploma');
  try {
    const b = await C.desenhar({ nome, clube, data, cod, classe: daClasse(id), paisagem: c.trechos.at(-1).paisagem });
    if (!quadro.isConnected) return;
    if (imagem) URL.revokeObjectURL(imagem.url);
    const arquivo = new File([b], `certificado-${id}.png`, { type: 'image/png' });
    imagem = { arquivo, url: URL.createObjectURL(b) };
    quadro.innerHTML = `<button data-acao="ampliar"><img src="${imagem.url}" width="1600" height="1130" alt="Certificado de ${esc(nome)}, trilha de ${esc(c.nome)}, código ${cod}. Toque para ver maior"></button>`;
    $('.cert .op').innerHTML = `<a class="forte" href="${imagem.url}" download="${arquivo.name}">Salvar imagem</a>${navigator.canShare?.({ files: [arquivo] }) ? '<button class="leve" data-acao="compartilhar">Compartilhar</button>' : ''}`;
  } catch { quadro.textContent = 'Não consegui desenhar o certificado. Feche o jogo, abra de novo e tente outra vez.'; }
}
const dataLonga = (d) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const LINK_RUIM = 'O link está incompleto ou foi alterado. Leia o QR code de novo ou copie o link inteiro.';
function telaConferir(r, erro = '') { // r: dados que vieram do QR code ou do link
  const com = (v) => (r ? `value="${esc(v)}"` : '');
  const aviso = r ? `Confere! ${esc(r.nome)}, ${esc(r.clube)}, concluiu a trilha de ${esc(r.classe.nome)} em ${dataLonga(r.data)}. Veja se o certificado mostra estes mesmos dados.` : erro;
  tela(`<main class="ajustes conferir"><button class="leve" data-ir="distintivos">Voltar</button><h1>Conferir</h1>
  <form class="painel" data-form="conferir">${r ? A.simbolo(r.classe, 'm') : ''}<h2>${r ? esc(r.nome) : 'Conferir um certificado'}</h2><p class="aviso ${r ? 'sim' : erro ? 'nao' : ''}" role="status">${aviso}</p>${r ? '' : '<p>Aponte a câmera do celular para o QR code: os dados se preenchem sozinhos. Se preferir, digite. Acentos e letras maiúsculas não fazem diferença.</p>'}${campo('nome', 'Nome completo', 60, com(r?.nome))}${campo('clube', 'Clube', 50, com(r?.clube))}<label class="campo"><b>Classe</b><select name="classe">${CLASSES.map((c) => `<option value="${c.id}" ${c.id === r?.classe.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>${campo('codigo', 'Código', 20, `placeholder="QC-00000-00000" autocapitalize="characters" spellcheck="false" ${com(r?.cod)}`)}<button class="forte">Conferir</button><p class="fonte">Digitando, a conferência compara o código com o nome, o clube e a classe. A data só é conferida pelo QR code ou pelo link.</p></form>
  <form class="painel" data-form="link"><h2>Conferir por link</h2><p>Recebeu o link do certificado? Cole aqui.</p><label class="campo"><b>Link do certificado</b><input name="link" type="text" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" required></label><button class="leve">Abrir link</button></form></main>`, { classe: 't-ajustes', aba: 'distintivos' });
}
// quem abre o link do QR code cai aqui; os dados saem do endereço para não ficarem no histórico
const parteDo = (link) => link.match(/#c=([\w-]+)/)?.[1];
const lido = () => parteDo(location.hash);
async function telaLida(parte) {
  if (location.hash) history.replaceState(null, '', location.pathname);
  const r = parte && await C.lerEndereco(parte);
  telaConferir(r, r ? '' : LINK_RUIM);
}
// mudou um dado: o resultado de antes não vale mais
document.addEventListener('input', (e) => { const f = e.target.form; if (f?.dataset.form === 'conferir') { const a = $('.aviso', f); a.className = 'aviso'; a.textContent = ''; } });
addEventListener('hashchange', () => { const p = lido(); if (p) telaLida(p); });
document.addEventListener('submit', async (e) => {
  const f = e.target, tipo = f.dataset.form;
  if (!tipo) return;
  e.preventDefault();
  if (tipo === 'link') return telaLida(parteDo(f.link.value));
  const v = Object.fromEntries(new FormData(f)), aviso = $('.aviso', f), nome = C.arrumar(v.nome), clube = C.arrumar(v.clube);
  if (tipo === 'conferir') {
    const ok = await C.conferir(nome, clube, v.classe, v.codigo);
    som(ok ? 'certo' : 'errado');
    aviso.className = `aviso ${ok ? 'sim' : 'nao'}`;
    aviso.textContent = ok ? `Confere! O código é de ${nome}, ${clube}, na trilha de ${nomeDa(v.classe)}.` : 'Não confere. Veja se o nome, o clube, a classe e o código estão iguais aos do certificado.';
    return;
  }
  aviso.textContent = C.problema(nome, clube);
  if (aviso.textContent) return;
  dialogo(`<h2>Está tudo certo?</h2><p class="confere"><b>${esc(nome)}</b><br>${esc(clube)}</p><p>Depois de confirmar, não dá para mudar.</p>`, [['Sim, está certo', () => { C.emitir(estado, carregadas.get(f.dataset.c), nome, clube); guardar(); som('festa'); telaCertificado(f.dataset.c); }], ['Quero corrigir']]);
});

// ---------- classes ----------
function telaClasses() {
  tela(`<main class="classes"><h1>Escolha a classe</h1><p>Cada classe avançada vem logo depois da regular.</p><ul>${CLASSES.map((c) => {
    const dados = carregadas.get(c.id), feitos = dados ? dados.nos.filter((n) => estado.nos[n.id]).length : 0;
    return `<li><button style="--b:${c.cor}" class="${c.avancada ? 'av' : ''}" ${c.pronta ? `data-classe="${c.id}"` : 'disabled'} ${c.id === estado.classe ? 'aria-current="true"' : ''}>${A.simbolo(c)}<span><b>${esc(c.nome)}</b><small>${c.pronta ? `${feitos} de ${dados?.nos.length ?? 0} fases` : 'Em breve'}</small>${c.id === estado.classe ? '<em>Você está aqui</em>' : feitos ? `<span class="barra"><i style="width:${feitos / dados.nos.length * 100}%"></i></span>` : ''}</span></button></li>`;
  }).join('')}</ul></main>`, { classe: 't-classes', aba: 'trilha' });
}

// ---------- tela cheia: só pode começar em um toque ----------
const temCheia = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const estaCheia = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
async function telaCheia(sim) { // devolve se deu certo
  const r = document.documentElement;
  if (sim === estaCheia()) return true;
  try {
    if (sim) await (r.requestFullscreen ? r.requestFullscreen({ navigationUI: 'hide' }) : r.webkitRequestFullscreen());
    else await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());
    return true;
  } catch { return false; } // o jogo segue na janela normal
}
const rotuloCheia = () => (estaCheia() ? 'Sair da tela cheia' : 'Abrir em tela cheia');
// some só quando o jogo já abre sem as barras e o aparelho não oferece mais que isso
function botaoCheia(onde = '') {
  return instalado && !temCheia ? '' : `<button class="cheia ${onde}" data-cheia aria-label="${rotuloCheia()}">${A.icone(estaCheia() ? 'janela' : 'cheia', 24)}</button>`;
}
const pintarCheia = () => { for (const b of document.querySelectorAll('[data-cheia]')) { b.innerHTML = A.icone(estaCheia() ? 'janela' : 'cheia', 24); b.setAttribute('aria-label', rotuloCheia()); } };
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, pintarCheia);
async function alternarCheia() {
  if (temCheia && await telaCheia(!estaCheia())) return;
  if (ehMaca && !instalado) return sugerirAtalho();
  dialogo('<h2>Tela cheia</h2><p>Este navegador não deixou abrir em tela cheia. Se você abriu o jogo por um link dentro de outro app, abra no Chrome e tente de novo.</p>', [['Entendi']]);
}

// ---------- ícone do jogo na tela inicial ----------
const ehMaca = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let convite = null, posIcone = false; // o Chrome entrega um convite pronto; os outros precisam do passo a passo
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; const b = $('[data-atalho]'); if (b) b.hidden = false; });
addEventListener('appinstalled', () => { convite = null; posIcone = true; document.querySelectorAll('[data-atalho]').forEach((b) => { b.hidden = true; }); });
const podeAtalho = () => !instalado && !posIcone && (!!convite || ehMaca || /Android/.test(navigator.userAgent));
const botaoAtalho = () => `<button class="leve" data-atalho data-acao="atalho" ${podeAtalho() ? '' : 'hidden'}>Pôr ícone na tela inicial</button>`;
async function instalar() {
  const c = convite; convite = null; // cada convite só vale uma vez
  c.prompt();
  await c.userChoice;
}
function sugerirAtalho() {
  const abre = '<h2>Jogo na tela inicial</h2><p>Crie um ícone do Quiz de Classe para abrir direto no jogo, como um app.</p>';
  if (convite) return dialogo(abre, [['Criar o ícone', instalar], ['Agora não']]);
  dialogo(abre + (ehMaca ? `<ol class="passos"><li>No Safari, toque em <b>Compartilhar</b>, o quadrado com a seta para cima.</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Toque em <b>Adicionar</b>.</li></ol><p><b>Atenção:</b> no iPhone e no iPad, o jogo do ícone guarda um progresso separado do navegador. ${Object.keys(estado.itens).length && B.configurado() ? 'Para levar o seu, ligue antes o backup no Google, em Ajustes.' : 'Crie o ícone antes de começar a trilha.'}</p>`
    : '<ol class="passos"><li>Abra o jogo no <b>Chrome</b> e toque no menu, os três pontinhos.</li><li>Escolha <b>Adicionar à tela inicial</b> ou <b>Instalar app</b>.</li><li>Confirme.</li></ol>'), [['Entendi']]);
}

// ---------- ajustes ----------
const chave = (id, t, x, sim = estado.ajustes[id]) => `<label class="chave"><span><b>${t}</b><small>${x}</small></span><input type="checkbox" role="switch" data-aj="${id}" ${sim ? 'checked' : ''}></label>`;
const volume = () => estado.ajustes.volume ?? 5;
const escolhasDeSom = () => `${chave('musica', 'Música de fundo', 'Desligue para ouvir só os efeitos')}
    <fieldset class="volume" ${estado.ajustes.musica ? '' : 'disabled'}><label>Volume da música <output>${volume()}</output><input type="range" name="volume" min="0" max="10" value="${volume()}" style="--v:${volume()}"></label></fieldset>
    <fieldset class="trilhas" ${estado.ajustes.musica ? '' : 'disabled'}><legend>Qual música?</legend>${['Variar', ...TRILHAS.map((t) => t.nome)].map((n, i) => `<label><input type="radio" name="trilha" value="${i}" ${(estado.ajustes.trilha || 0) === i ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
    ${chave('som', 'Efeitos', 'Toques de acerto, de erro e de festa')}`;
// no meio da fase: as mesmas escolhas, sem sair da pergunta
function regular() {
  V.calar();
  dialogo(`<h2>Ajustes</h2>${escolhasDeSom()}${temCheia ? chave('cheia', 'Tela cheia', 'Esconde as barras do navegador', estaCheia()) : ''}`, [['Voltar à fase']]);
  caixa.classList.add('regular');
}
function telaAjustes(aviso = '') {
  tela(`<main class="ajustes dupla"><h1>Ajustes</h1>
    <section class="painel"><h2>Som</h2>${escolhasDeSom()}</section>
    <section class="painel"><h2>Jogo</h2>${temCheia ? chave('cheia', 'Tela cheia', 'Abre sozinha quando você entra no jogo') : ''}${chave('calmo', 'Relógio mais calmo', 'Dá mais tempo nos desafios')}${chave('livre', 'Abrir toda a trilha', 'Para instrutores conferirem o conteúdo')}</section>
    ${B.configurado() ? `<section class="painel"><h2>Backup no Google</h2><p>Opcional. Guarda o progresso do jogo e o nome do certificado, se houver, numa pasta escondida da conta. Com ele ligado, o jogo salva sozinho e dá para continuar em outro aparelho com a mesma conta. O app não vê seu nome no Google, e-mail, foto nem seus arquivos. Peça ajuda a um adulto.</p><p><a href="privacidade.html">Política de privacidade</a></p><button class="forte" data-nuvem="">${B.conectado() ? 'Salvar agora' : estado.nuvem ? 'Conectar de novo' : 'Ligar o backup'}</button><p class="aviso" role="status">${esc(aviso)}</p>${estado.nuvem ? `<p class="salvo" data-salvo>${situacao()}</p><button class="leve" data-acao="desligarnuvem">Desligar neste aparelho</button>` : ''}</section>` : ''}
    ${podeAtalho() ? `<section class="painel"><h2>Ícone do jogo</h2><p>Abra direto no jogo, como um app.</p>${botaoAtalho()}</section>` : ''}
    <section class="painel"><h2>Para o instrutor</h2><p>Veja os temas que mais precisam de reforço.</p><button class="leve" data-ir="instrutor">Ver o que reforçar</button><button class="leve" data-acao="conferir">Conferir um certificado</button></section>
    <section class="painel"><h2>Seu progresso</h2><p>${podeGuardar ? (estado.nuvem ? 'Fica guardado neste aparelho e na sua conta Google.' : 'Fica guardado só neste aparelho, neste navegador.') : 'Este navegador não deixou guardar o progresso. Saia do modo anônimo para não perder nada.'}</p><button class="leve" data-apagar>Recomeçar do zero</button></section>
    <section class="painel creditos"><h2>Sobre</h2><p><a href="privacidade.html">Política de privacidade</a><br><a href="termos.html">Termos de serviço</a></p><p>Feito para estudar com o seu clube. As atividades práticas do cartão são avaliadas pelo instrutor, não pelo jogo. Projeto independente, sem vínculo oficial.</p><p>Emergência não espera: SAMU 192, Bombeiros 193.</p><p>Os textos bíblicos são da Bíblia Sagrada, Nova Versão Internacional, NVI, © Biblica, Inc. Todos os direitos reservados. Os demais trechos da Bíblia são resumidos com nossas palavras.</p><p>Perguntas escritas com base nos cadernos das classes, em <i>Vaso de Barro</i>, de Neila D. Oliveira, <i>Servo de Deus e Amigo de Todos</i>, de Maksym Krupskyi, <i>Além da Magia</i>, de Denis Cruz, <i>A História da Vida</i>, <i>Expedição Galápagos</i> e <i>Nos Bastidores da Mídia</i>, de Michelson Borges, todos da CPB, em <i>No Poder do Espírito</i>, <i>Nossa Herança</i> e <i>Pioneiros Adventistas</i>, no artigo “John Nevins Andrews: um legado de missão”, de Edmilson Marçal (Centro de Pesquisas Ellen G. White, 2023), e nos livros de Ellen G. White: <i>Caminho a Cristo</i>, <i>Primeiros Escritos</i>, <i>Temperança</i>, <i>O Desejado de Todas as Nações</i>, <i>O Maior Discurso de Cristo</i>, <i>Serviço Cristão</i> e <i>A Ciência do Bom Viver</i>. Os livros não estão no app: leia os originais!</p></section></main>`, { classe: 't-ajustes', aba: 'ajustes' });
}

// ---------- para o instrutor: só mostra o que já está guardado neste aparelho ----------
function telaInstrutor() {
  const vez = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const blocos = todas().map((c) => {
    const vistas = [...c.q.keys()].filter((id) => estado.itens[id]);
    if (!vistas.length) return '';
    const dom = vistas.filter((id) => M.dominado(estado.itens[id])).length, lista = M.paraReforcar(c, estado), top = lista.slice(0, 8);
    return `<section class="painel"><h2>${esc(c.nome)}</h2><p>${vez(vistas.length, 'pergunta respondida', 'perguntas respondidas')}, ${vez(dom, 'dominada', 'dominadas')}.</p>${top.length
      ? `<ol class="reforco">${top.map(({ licao: l, questoes: qs, erros }) => `<li><h3>${esc(l.nome)}${l.seg ? ' <span class="selo">Segurança</span>' : ''}</h3><p>${esc(assunto(l))}</p><p class="fonte">Errou ${vez(erros, 'vez', 'vezes')}, em ${vez(qs.length, 'pergunta', 'perguntas')}. Requisito ${esc(l.req)}</p><details><summary>Ver as perguntas</summary><ul>${qs.map((q) => `<li><b>${esc(q.p).replace('____', '...')}</b><span>${esc(M.gabarito(q))}</span></li>`).join('')}</ul></details><button class="leve" data-acao="treinar" data-licao="${l.id}">Treinar agora</button></li>`).join('')}</ol>${lista.length > top.length ? `<p class="fonte">E mais ${vez(lista.length - top.length, 'lição', 'lições')} com erros menores.</p>` : ''}`
      : '<p>Nada para reforçar por enquanto.</p>'}</section>`;
  }).join('');
  tela(`<main class="ajustes instrutor"><button class="leve" data-ir="ajustes">Voltar aos ajustes</button><h1>O que reforçar</h1><p>Use para escolher o assunto da próxima reunião, não para dar nota. O tema sai da lista quando a criança acerta em dois dias diferentes. Nada sai deste aparelho por aqui.</p>${blocos || '<section class="painel"><p>Ainda não há respostas neste aparelho. Volte depois da primeira lição.</p></section>'}</main>`, { classe: 't-ajustes', aba: 'ajustes' });
}

// ---------- backup automático ----------
// Com o backup ligado, o jogo salva sozinho: durante a fase, no fim dela e ao sair da tela.
// Antes de gravar, junta o que outro aparelho tenha salvado, para um não apagar o avanço do outro.
let nuvem = '', espera = null, indo = null, tentou = false, abrindo = false, devoCheia = false;
const ESPERA = 10000;
const horaDo = (t) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const situacao = () => (nuvem === 'indo' ? 'Salvando no Google...'
  : nuvem === 'rede' ? 'Sem resposta do Google. Está salvo neste aparelho e o jogo tenta de novo sozinho.'
    : !B.conectado() ? `Salvamento automático parado.${typeof estado.nuvem === 'number' ? ` Último: ${horaDo(estado.nuvem)}.` : ''}` : `Salvo no Google: ${horaDo(estado.nuvem)}`);
const pintarNuvem = (s) => { nuvem = s; document.querySelectorAll('[data-salvo]').forEach((e) => { e.textContent = situacao(); }); };
const botaoNuvem = () => (!B.configurado() || !estado.nuvem ? '' : B.conectado() ? `<p class="salvo" data-salvo>${situacao()}</p>` : '<button class="leve" data-nuvem="fim">Salvar no Google</button>');
const naFase = () => app.classList.contains('t-sessao') || app.classList.contains('t-vitoria');

function agendarNuvem(ms = ESPERA) { if (estado.nuvem && B.conectado()) espera ||= setTimeout(sincronizar, ms); }
function sincronizar() {
  clearTimeout(espera); espera = null;
  if (!estado.nuvem || !B.conectado()) return Promise.resolve();
  return indo ||= trocar().finally(() => { indo = null; if (sujo) agendarNuvem(nuvem === 'rede' ? 30000 : ESPERA); });
}
async function trocar() {
  pintarNuvem('indo');
  try {
    const la = await B.baixar();
    if (la ? receber(la) : B.vazio()) sujo = true;
    if (sujo) { sujo = false; await B.salvar(estado); }
    estado.nuvem = Date.now(); gravar();
    pintarNuvem('');
  } catch { sujo = true; pintarNuvem(B.conectado() ? 'rede' : ''); }
}
// junta o que veio do Google; devolve se este aparelho tem algo que falta lá
function receber(la) {
  const trouxe = M.falta(la, estado), falta = M.falta(estado, la), recente = (la.mod || 0) > (estado.mod || 0);
  const classe = recente && !sujo && !naFase() && carregadas.has(la.classe) ? la.classe : estado.classe, mudou = trouxe || classe !== estado.classe;
  estado = { ...M.mesclar(estado, la), classe, mod: Math.max(estado.mod || 0, la.mod || 0) };
  gravar();
  if (mudou && app.classList.contains('t-trilha') && !caixa.open) { pintar(); telaTrilha(); }
  return falta;
}
// a permissão vence em cerca de uma hora: renova em um toque da criança, porque o navegador só abre a janela do Google assim
const podeRenovar = () => B.configurado() && estado.nuvem && !estado.semAuto && !tentou && !B.conectado() && navigator.onLine;
const desligarNuvem = () => { clearTimeout(espera); espera = null; B.desligar(); delete estado.nuvem; delete estado.semAuto; };
async function renovar() {
  tentou = abrindo = true;
  try { await B.conectar(true); tentou = false; await sincronizar(); } catch (e) { if (e.recusou) { estado.semAuto = true; gravar(); } } finally { abrindo = false; }
}
document.addEventListener('visibilitychange', () => {
  if (!estado.nuvem || !B.conectado()) return;
  if (document.hidden) { if (sujo && !indo) { sujo = false; B.salvar(estado, true).catch(() => { sujo = true; }); } } else sincronizar();
});
addEventListener('online', () => sincronizar());

async function ligarNuvem(b) {
  const onde = b.dataset.nuvem;
  try {
    await B.conectar();
    const la = await B.baixar();
    if (la) { const novo = !Object.keys(estado.itens).length; if (novo) { estado.mod = 0; sujo = false; } receber(la); }
    estado.nuvem = Date.now(); delete estado.semAuto; tentou = false;
    guardar();
    await sincronizar();
    if (nuvem === 'rede') throw new Error('Sem resposta do Google. O jogo tenta de novo sozinho.');
    if (onde === 'fim') { b.outerHTML = botaoNuvem(); return; }
    if (onde === 'inicio') { if (!carregadas.has(estado.classe)) estado.classe = 'amigo'; pintar(); return la ? telaTrilha() : telaAjustes('Ainda não havia progresso nessa conta. O backup está ligado a partir de agora.'); }
    telaAjustes('Pronto! Agora o jogo salva sozinho.');
  } catch (e) {
    if (onde) { b.disabled = false; b.textContent = e.message; return; }
    telaAjustes(e.message);
  }
}
// ---------- eventos ----------
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled || caixa.contains(b) || Date.now() - soltou < 60) return;
  const d = b.dataset;
  if ((d.acao === 'trilha' || (d.ir && !naFase())) && podeRenovar()) { devoCheia = estaCheia() || (estado.ajustes.cheia && app.classList.contains('t-capa')); renovar(); } // a janela do Google e a tela cheia não abrem no mesmo toque
  else if (devoCheia && !abrindo) { devoCheia = false; telaCheia(true); }
  else if (d.ir && app.classList.contains('t-capa')) telaCheia(estado.ajustes.cheia);
  if (d.ir) IR[d.ir]();
  else if (d.no) abrirNo(+d.no);
  else if (d.classe) { estado.classe = d.classe; guardar(); pintar(); telaTrilha(); }
  else if ('musica' in d) { const m = estado.ajustes.musica = !estado.ajustes.musica; guardar(); ligarMusica(); b.innerHTML = iconeMusica(); b.setAttribute('aria-pressed', m); }
  else if ('cheia' in d) alternarCheia();
  else if (d.acao) ACOES[d.acao](b);
  else if ('nuvem' in d) { b.disabled = true; b.textContent = 'Conectando...'; ligarNuvem(b); }
  else if ('apagar' in d) dialogo('<h2>Apagar tudo?</h2><p>Fases, recordes e distintivos deste aparelho serão apagados. Não dá para desfazer.</p>' + (estado.nuvem ? '<p>O backup será desligado neste aparelho. A cópia do Google continua lá e volta se você ligar de novo.</p>' : '') + (estado.cert ? '<p>O certificado que você já fez continua guardado, com o mesmo nome.</p>' : ''), [['Não, quero manter'], ['Sim, apagar', () => { const aj = estado.ajustes; desligarNuvem(); estado = { ...M.estadoNovo(), ajustes: aj, cert: estado.cert, viuAtalho: estado.viuAtalho }; guardar(); pintar(); telaTrilha(); }]]);
  else if (app.classList.contains('t-sessao')) cliqueSessao(b);
});
// muda enquanto arrasta e guarda ao soltar
document.addEventListener('input', (e) => { const c = e.target; if (c.name !== 'volume') return; estado.ajustes.volume = +c.value; c.style.setProperty('--v', c.value); $('output', c.parentNode).textContent = c.value; volumeMusica(+c.value); });
document.addEventListener('change', (e) => { if (e.target.name === 'volume') guardar(); const k = e.target.dataset.aj; if (k) { estado.ajustes[k] = e.target.checked; guardar(); if (k === 'musica') { ligarMusica(); e.target.closest('section,dialog').querySelectorAll('.volume,.trilhas').forEach((f) => { f.disabled = !estado.ajustes.musica; }); } if (k === 'cheia') telaCheia(e.target.checked); som('tique'); }
  if (e.target.name === 'trilha') { estado.ajustes.trilha = +e.target.value; guardar(); ligarMusica(); som('tique'); } });
// o navegador só libera áudio depois do primeiro toque
for (const ev of ['pointerup', 'keydown']) document.addEventListener(ev, () => { if (estado.ajustes.som) prepararSons(); if (estado.ajustes.musica) ligarMusica(); });

// ---------- tela de início: aparece sempre que a página abre ----------
const ligarMusica = () => { volumeMusica(volume()); musica(estado.ajustes.musica, estado.ajustes.trilha || 0); };
const iconeMusica = () => A.icone(estado.ajustes.musica ? 'som' : 'mudo', 28);
function telaInicio() {
  const volta = Object.keys(estado.itens).length > 0, c = CLASSES.find((x) => x.id === estado.classe), f = M.fogueira(estado);
  const nome = volta ? esc(c.nome) : 'Boas-vindas à trilha!';
  const texto = !volta ? 'Seu cartão, um passo por dia.' : f.atual ? `${f.atual} ${f.atual === 1 ? 'dia' : 'dias'} de fogueira.` : 'Sua trilha está esperando.';
  tela(`<main class="entrada${volta ? '' : ' nova'}">${A.marEntrada}<div class="folheto">${A.mapaEntrada}<h1><img src="img/logo.png" width="344" height="208" alt="Quiz de Classe"></h1>
    <div class="op"><div class="boas">${volta ? A.simbolo(c) : ''}<p><b>${nome}</b>${texto}</p></div><button class="forte" data-ir="trilha">${volta ? 'Continuar' : 'Começar'}</button>${!volta && B.configurado() ? '<button class="leve do-drive" data-nuvem="inicio"><img src="img/drive.png" width="24" height="24" alt="">Trazer do Google Drive</button>' : ''}${botaoAtalho()}</div></div>
    <button class="cheia canto musica" data-musica aria-label="Música" aria-pressed="${estado.ajustes.musica}">${iconeMusica()}</button></main>`, { classe: 't-capa ceu-dia' });
}
// espera o desenho da entrada, mas só um pouco: com internet lenta, o jogo abre mesmo assim
const desenho = Promise.race([Promise.allSettled(['logo', 'ilhas', 'capa', 'inicio'].map((n) => { const i = new Image(); i.src = `img/${n}.png`; return i.decode(); })), new Promise((ok) => setTimeout(ok, 2500))]);
try {
  await Promise.all(CLASSES.filter((c) => c.pronta).map((c) => carregarClasse(c.id)));
  if (!lido()) await desenho;
  if (!carregadas.has(estado.classe)) estado.classe = 'amigo';
  pintar();
  if (lido()) telaLida(lido()); else telaInicio();
} catch {
  app.innerHTML = '<main class="capa"><h1>Sem sinal na trilha</h1><p>Não consegui carregar as perguntas. Confira a internet e abra de novo.</p></main>';
}
// deixa a janela do Google pronta para quem já ligou o backup
if (podeRenovar()) B.carregar().catch(() => {});
if (B.conectado()) sincronizar();
if ('serviceWorker' in navigator && isSecureContext) {
  // versão nova: entra na hora se a pessoa ainda está na tela de início
  const antiga = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (antiga && app.classList.contains('t-capa') && !caixa.open) location.reload(); });
  navigator.serviceWorker.register('sw.js');
}
