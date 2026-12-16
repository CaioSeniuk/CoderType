// Rodar: npm test (compila e roda com o executor de testes do Node, sem dependências)
const test = require('node:test');
const assert = require('node:assert');
const { mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { carregar } = require('../dist/projetos');

const etapa = n => ({ title: 'Etapa ' + n, why: 'w', explain: 'e', checkpoint: 'c', syntax: [1, 2, 3].map(i => ({ term: 't' + i, text: 'x' })), files: [{ path: 'a.cs', code: ['linha 1', 'linha 2'] }] });
const projeto = (extra = {}) => ({ id: 'p', name: 'P', stacks: [{ id: 's', area: 'A', name: 'S', steps: Array.from({ length: 10 }, (_, i) => etapa(i + 1)) }], ...extra });
const pasta = arquivos => {
  const d = mkdtempSync(join(tmpdir(), 'coder-'));
  for (const [nome, p] of Object.entries(arquivos)) writeFileSync(join(d, nome), typeof p === 'string' ? p : JSON.stringify(p));
  return d;
};

test('a pasta real de lições carrega e junta as linhas do código', () => {
  const ps = carregar(join(__dirname, '..', 'projects'));
  assert.ok(ps.length >= 1);
  for (const st of ps[0].stacks) assert.equal(st.steps.length, 10);
  assert.equal(typeof ps[0].stacks[0].steps[0].files[0].code, 'string');
});

test('projeto válido: code vira texto com quebras de linha', () => {
  const [p] = carregar(pasta({ 'a.json': projeto() }));
  assert.equal(p.stacks[0].steps[0].files[0].code, 'linha 1\nlinha 2');
});

test('dois arquivos com o mesmo id: erro dizendo o arquivo', () => {
  assert.throws(() => carregar(pasta({ 'a.json': projeto(), 'b.json': projeto() })), /b\.json.*"p" já é usado/);
});

test('JSON quebrado: erro dizendo o arquivo', () => {
  assert.throws(() => carregar(pasta({ 'ruim.json': '{quebrado' })), /ruim\.json: JSON inválido/);
});

test('stack com 9 etapas: erro dizendo arquivo e stack', () => {
  const p = projeto(); p.stacks[0].steps.pop();
  assert.throws(() => carregar(pasta({ 'a.json': p })), /a\.json \/ S: .*10 etapas/);
});

test('etapa sem why, sem arquivos ou com pouca sintaxe: erro dizendo a etapa', () => {
  for (const [campo, valor] of [['why', ''], ['files', []], ['syntax', [{ term: 'x', text: 'y' }]]]) {
    const p = projeto(); p.stacks[0].steps[4][campo] = valor;
    assert.throws(() => carregar(pasta({ 'a.json': p })), /a\.json \/ S \/ etapa 5/, campo);
  }
});

test('arquivo com code que não é lista: erro', () => {
  const p = projeto(); p.stacks[0].steps[0].files[0].code = 'texto solto';
  assert.throws(() => carregar(pasta({ 'a.json': p })), /code \(lista de linhas\)/);
});

test('títulos de etapa repetidos: erro (o ✓ e o rascunho usam o título)', () => {
  const p = projeto(); p.stacks[0].steps[1].title = 'Etapa 1';
  assert.throws(() => carregar(pasta({ 'a.json': p })), /títulos de etapa repetidos/);
});

test('id de stack repetido dentro do projeto: erro', () => {
  const p = projeto(); p.stacks.push(JSON.parse(JSON.stringify(p.stacks[0])));
  assert.throws(() => carregar(pasta({ 'a.json': p })), /id de stack "s" está repetido/);
});
