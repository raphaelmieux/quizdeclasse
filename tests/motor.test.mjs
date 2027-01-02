import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../js/motor.js';
import * as C from '../js/certificado.js';

const ler = (id) => M.indexar(JSON.parse(readFileSync(new URL(`../data/${id}.json`, import.meta.url))));
const classe = ler('amigo'), natureza = ler('amigo-da-natureza');
const todas = [classe, natureza, ler('companheiro'), ler('companheiro-de-excursionismo'), ler('pesquisador'), ler('pesquisador-de-campo-e-bosque'), ler('pioneiro'), ler('pioneiro-de-novas-fronteiras'), ler('excursionista'), ler('excursionista-na-mata'), ler('guia'), ler('guia-de-exploracao')];

test('acerto sobe os intervalos 3, 7, 14, 30, 60', () => {
  const e = M.estadoNovo();
  let dia = 100;
  for (const esperado of [3, 7, 14, 30, 60, 60]) {
    M.registrar(e, 'x', true, dia);
    assert.equal(e.itens.x.d - dia, esperado);
    dia = e.itens.x.d;
  }
});

test('erro volta amanhã e acertar no mesmo dia não apaga isso', () => {
  const e = M.estadoNovo();
  M.registrar(e, 'x', true, 10);
  M.registrar(e, 'x', false, 13);
  M.registrar(e, 'x', true, 13);
  assert.equal(e.itens.x.d, 14);
  assert.equal(M.dominado(e.itens.x), false);
});

test('domínio exige acertos em dois dias diferentes', () => {
  const e = M.estadoNovo();
  M.registrar(e, 'x', true, 10); M.registrar(e, 'x', true, 10);
  assert.equal(M.dominado(e.itens.x), false);
  M.registrar(e, 'x', true, 11);
  assert.equal(M.dominado(e.itens.x), true);
  assert.equal(e.itens.x.d, 13, 'acerto antes da hora não estica o prazo');
});

test('fogueira conta dias seguidos e tolera o dia de hoje em aberto', () => {
  const e = { ...M.estadoNovo(), dias: [1, 2, 3, 7, 8] };
  assert.deepEqual(M.fogueira(e, 9), { atual: 2, maior: 3, hoje: false, total: 5 });
  assert.equal(M.fogueira(e, 10).atual, 0);
});

test('variantes mantêm o gabarito de todas as questões', () => {
  for (const c of todas) for (const q of c.q.values()) for (let k = 0; k < 12; k++) {
    const v = M.variante(q);
    assert.equal(v.id, q.id);
    if (q.tipo === 'mc') {
      const dita = v.resposta ?? null;
      if (dita !== null) assert.equal(v.certa, dita === q.certa);
      else assert.equal(v.certa, v.p === q.p.replace('____', q.certa));
    }
    if (q.tipo === 'ord' && v !== q) assert.equal(q.itens.indexOf(v.certa) - 1, q.itens.findIndex((x) => v.p.includes(`“${x}”`)));
    if (q.tipo === 'par') assert.ok(q.pares.some(([a, b]) => v.p.includes(`“${a}”`) && b === v.certa));
    if (v.tipo === 'mc') assert.ok(!v.erradas.includes(v.certa) && v.erradas.length >= 2);
  }
});

test('desafio tem 10 questões, sem temas de segurança, em todos os trechos', () => {
  for (const c of todas) c.trechos.forEach((_, i) => {
    const d = M.montarDesafio(c, i, M.estadoNovo());
    assert.equal(d.length, 10);
    assert.equal(new Set(d.map((q) => q.id)).size, 10);
    assert.ok(d.every((q) => !q.seg && q.trecho === i));
    const t = M.tempoDesafio(d);
    assert.ok(t >= 60 && t <= 240, `tempo ${t}`);
  });
});

test('a partir da segunda lição, começa com revisão; as perguntas são só do próprio grupo', () => {
  const e = M.estadoNovo();
  const [l1, l2] = classe.trechos[0].licoes;
  assert.equal(M.montarLicao(classe, l1, e, 1).aquecer.length, 0);
  classe.trechos[0].licoes.forEach((l) => l.questoes.forEach((q) => M.registrar(e, q.id, true, 1)));
  classe.trechos[1].licoes.forEach((l) => l.questoes.forEach((q) => M.registrar(e, q.id, true, 2)));
  const m = M.montarLicao(classe, l2, e, 4);
  assert.equal(m.aquecer.length, 2);
  assert.ok(m.aquecer.every((q) => q.licao !== l2 && q.trecho === 0));
  const r = M.montarRevisao(classe, 1, 3, e);
  assert.equal(r.length, 10);
  assert.ok(r.every((q) => q.trecho === 1));
});

test('mesclar nunca perde progresso', () => {
  const a = M.estadoNovo(), b = M.estadoNovo();
  M.registrar(a, 'x', true, 1, 10); M.registrar(b, 'x', false, 2, 20); M.registrar(b, 'y', true, 2, 20);
  a.rec.d = 50; b.rec.d = 40; a.dias = [1]; b.dias = [2]; b.nos.n = 5;
  const m = M.mesclar(a, b);
  assert.equal(m.itens.x.e, 1); assert.ok(m.itens.y); assert.equal(m.rec.d, 40);
  assert.deepEqual(m.dias, [1, 2]); assert.equal(m.nos.n, 5);
});

test('erro fica pendente até ser corrigido, sem repetir nem sumir', () => {
  const e = M.estadoNovo(), [q1, q2] = [...classe.q.keys()];
  M.anotarErro(e, q1, false); M.anotarErro(e, q2, false); M.anotarErro(e, q1, false);
  assert.deepEqual(e.pend, [q2, q1]);
  assert.deepEqual(M.montarCorrecao(todas, e).map((q) => [q.id, q.volta]), [[q2, true], [q1, true]]);
  M.anotarErro(e, q2, true);
  assert.deepEqual(e.pend, [q1]);
});

test('progresso antigo, sem a lista de correções, continua valendo; questão que saiu do app não trava', () => {
  const e = { itens: {} };
  M.anotarErro(e, 'nao-existe', false);
  assert.deepEqual(M.montarCorrecao(todas, e), []);
  assert.deepEqual(e.pend, []);
  assert.deepEqual(M.mesclar({ itens: {} }, { pend: ['x'] }).pend, []);
});

test('combo comemora em degraus que só crescem', () => {
  const festas = [...Array(41).keys()].filter((n) => M.combo(n).festa);
  assert.deepEqual(festas, [3, 5, 8, 10, 15, 20, 30, 40]);
  for (let n = 1; n < 41; n++) assert.ok(M.combo(n).grau >= M.combo(n - 1).grau);
});

test('arrastar: pôr, mudar de lugar e devolver', () => {
  assert.deepEqual(M.encaixar(['a', 'b', 'c'], 'x', 1), ['a', 'x', 'b', 'c']);
  assert.deepEqual(M.encaixar(['a', 'b', 'c'], 'a', 3), ['b', 'c', 'a']);
  assert.deepEqual(M.encaixar(['a', 'b', 'c'], 'c', 0), ['c', 'a', 'b']);
  assert.deepEqual(M.encaixar(['a', 'b', 'c'], 'b', null), ['a', 'c']);
  assert.deepEqual(M.encaixar(['a'], 'z', 9), ['a', 'z']);
});

test('toda lição diz de que trata, e a de livro apresenta o livro', () => {
  for (const c of todas) for (const t of c.trechos) for (const l of t.licoes) {
    assert.ok(l.ctx && l.ctx.length <= 70, l.id);
    if (/^Livro /.test(l.ctx) && !/^Livros? de|^Livro do profeta/.test(l.ctx)) assert.ok(l.abre?.length > 60, l.id);
  }
});

test('página do instrutor: só o que errou e ainda não domina, do mais difícil ao mais fácil', () => {
  const e = M.estadoNovo(), [l1, l2, l3] = classe.trechos[0].licoes;
  M.registrar(e, l1.questoes[0].id, false, 5);
  M.registrar(e, l2.questoes[0].id, false, 5); M.registrar(e, l2.questoes[1].id, false, 5);
  M.registrar(e, l3.questoes[0].id, true, 5);
  assert.deepEqual(M.paraReforcar(classe, e).map((x) => [x.licao.id, x.erros]), [[l2.id, 2], [l1.id, 1]]);
  M.registrar(e, l1.questoes[0].id, true, 6); M.registrar(e, l1.questoes[0].id, true, 9);
  assert.deepEqual(M.paraReforcar(classe, e).map((x) => x.licao.id), [l2.id]);
  for (const c of todas) for (const q of c.q.values()) assert.ok(M.gabarito(q).length > 0, q.id);
});

test('certificado: mesmo nome, clube e classe dão sempre o mesmo código', async () => {
  const a = await C.codigo('José da Silva', 'Clube Águias', 'amigo');
  assert.match(a, /^QC-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);
  assert.equal(await C.codigo('  jose  DA silva ', 'aguias', 'amigo'), a);
  for (const x of [['João da Silva', 'Águias', 'amigo'], ['José da Silva', 'Leões', 'amigo'], ['José da Silva', 'Águias', 'guia']]) assert.notEqual(await C.codigo(...x), a);
  assert.ok(await C.conferir('Jose da Silva', 'Águias', 'amigo', a.toLowerCase().replaceAll('-', ' ')));
  assert.equal(await C.conferir('Jose da Silva', 'Águias', 'companheiro', a), false);
});

test('certificado: só com a trilha inteira, e o primeiro nome fica', () => {
  const e = M.estadoNovo();
  classe.nos.slice(1).forEach((n) => { e.nos[n.id] = 5; });
  assert.equal(C.emitir(e, classe, 'Ana Lima', 'Leões'), null);
  e.nos[classe.nos[0].id] = 9;
  C.emitir(e, classe, 'Ana Lima', 'Leões', 100);
  C.emitir(e, classe, 'Bia Souza', 'Tigres', 200);
  assert.deepEqual(e.cert, { nome: 'Ana Lima', clube: 'Leões', em: 100, datas: { amigo: 9 } });
  // apagou tudo, emitiu com outro nome e depois ligou o backup: volta o primeiro
  const outro = { ...M.estadoNovo(), cert: { nome: 'Bia Souza', clube: 'Tigres', em: 300, datas: { amigo: 250, guia: 260 } } };
  assert.deepEqual(M.mesclar(outro, e).cert, { nome: 'Ana Lima', clube: 'Leões', em: 100, datas: { amigo: 9, guia: 260 } });
  assert.equal(M.mesclar(M.estadoNovo(), M.estadoNovo()).cert, null);
});

test('combo atravessa fases, só o erro zera, e o backup traz o mais recente', () => {
  const e = M.estadoNovo();
  for (let i = 1; i <= 4; i++) assert.equal(M.contarCombo(e, true, i), i);
  assert.equal(M.contarCombo(e, false, 5), 0);
  assert.equal(M.contarCombo(e, true, 6), 1);
  assert.equal(e.seq, 4);
  const antigo = { ...M.estadoNovo(), combo: { n: 9, t: 3 } }, semCombo = M.estadoNovo(); delete semCombo.combo;
  assert.equal(M.mesclar(antigo, e).combo.n, 1); assert.equal(M.mesclar(e, antigo).combo.n, 1);
  assert.equal(M.mesclar(e, semCombo).combo.n, 1); assert.equal(M.mesclar(semCombo, semCombo).combo.n, 0);
});

test('falta aponta só o que o outro aparelho não tem', () => {
  const a = { itens: { x: { t: 5 } }, nos: { n: 1 }, rec: { d: 40 }, dist: { d: 1 }, dias: [1], seq: 3 }, b = structuredClone(a);
  assert.equal(M.falta(a, b), false);
  for (const muda of [(e) => { e.itens.x.t = 6; }, (e) => { e.nos.m = 1; }, (e) => { e.rec.d = 30; }, (e) => { e.dias.push(2); }, (e) => { e.seq = 4; }, (e) => { e.combo = { n: 0, t: 9 }; }, (e) => { e.cert = { em: 1, datas: {} }; }]) {
    const c = structuredClone(a); muda(c);
    assert.equal(M.falta(c, b), true); assert.equal(M.falta(b, c), false); assert.equal(M.falta(M.mesclar(b, c), c), false);
  }
});
