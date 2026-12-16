// Rodar: npm test (compila e roda com o executor de testes do Node, sem dependências)
const test = require('node:test');
const assert = require('node:assert');
const { mkdirSync, mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { carregar } = require('../dist/projetos');

const etapa = n => ({ title: 'Etapa ' + n, why: 'w', explain: 'e', checkpoint: 'c', syntax: [1, 2, 3].map(i => ({ term: 't' + i, text: 'x' })), files: { 'api/A.cs': 'linha 1\nlinha 2\n' } });
const projeto = (extra = {}) => ({ id: 'p', name: 'P', stacks: [{ id: 's', area: 'A', name: 'S', steps: Array.from({ length: 3 }, (_, i) => etapa(i + 1)) }], ...extra });

// Grava um projeto (em objeto) no formato de pastas: projeto.json, NN-stack/stack.json, NN-etapa/etapa.json e files/
function pasta(projetos) {
  const raiz = mkdtempSync(join(tmpdir(), 'coder-'));
  const gravar = (c, t) => { mkdirSync(dirname(c), { recursive: true }); writeFileSync(c, typeof t === 'string' ? t : JSON.stringify(t)); };
  for (const [dir, p] of Object.entries(projetos)) {
    if (typeof p === 'string') { gravar(join(raiz, dir, 'projeto.json'), p); continue; }
    const { stacks, ...meta } = p;
    gravar(join(raiz, dir, 'projeto.json'), meta);
    stacks.forEach((st, si) => {
      const { steps, ...metaStack } = st;
      const d = join(raiz, dir, String(si + 1).padStart(2, '0') + '-' + st.id);
      gravar(join(d, 'stack.json'), metaStack);
      steps.forEach((e, ei) => {
        const { files, ...metaEtapa } = e;
        const ed = join(d, String(ei + 1).padStart(2, '0') + '-e');
        gravar(join(ed, 'etapa.json'), { ...metaEtapa, files: Object.keys(files) });
        for (const [c, codigo] of Object.entries(files)) gravar(join(ed, 'files', c), codigo);
      });
    });
  }
  return raiz;
}
const um = (mexer, dir = 'a') => { const p = projeto(); mexer(p); return pasta({ [dir]: p }); };

test('a pasta real de lições carrega, em ordem, com o código como texto', () => {
  const ps = carregar(join(__dirname, '..', 'projects'));
  assert.ok(ps.length >= 1);
  for (const st of ps[0].stacks) assert.ok(st.steps.length >= 1);
  assert.equal(typeof ps[0].stacks[0].steps[0].files[0].code, 'string');
  assert.match(ps[0].stacks[0].steps[0].files[0].path, /^api\/.+\.cs$/);
});

test('projeto válido: código vira texto sem a quebra de linha final', () => {
  const [p] = carregar(pasta({ a: projeto() }));
  assert.equal(p.stacks[0].steps[0].files[0].code, 'linha 1\nlinha 2');
  assert.deepEqual(p.stacks[0].steps.map(e => e.title), ['Etapa 1', 'Etapa 2', 'Etapa 3']);
});

test('CRLF (Windows) vira LF', () => {
  const [p] = carregar(um(p => { p.stacks[0].steps[0].files['api/A.cs'] = 'a\r\nb\r\n'; }));
  assert.equal(p.stacks[0].steps[0].files[0].code, 'a\nb');
});

test('a ordem dos arquivos segue a lista do etapa.json, não o alfabeto', () => {
  const [p] = carregar(um(p => { p.stacks[0].steps[0].files = { 'api/Z.cs': 'z', 'api/A.cs': 'a' }; }));
  assert.deepEqual(p.stacks[0].steps[0].files.map(f => f.path), ['api/Z.cs', 'api/A.cs']);
});

test('dois projetos com o mesmo id: erro dizendo a pasta', () => {
  assert.throws(() => carregar(pasta({ a: projeto(), b: projeto() })), /b: o id "p" já é usado/);
});

test('JSON quebrado: erro dizendo o arquivo', () => {
  assert.throws(() => carregar(pasta({ ruim: '{quebrado' })), /ruim\/projeto\.json: JSON inválido/);
});

test('pasta sem projeto.json: erro, em vez de ser ignorada', () => {
  const raiz = pasta({ a: projeto() }); mkdirSync(join(raiz, 'esquecida'));
  assert.throws(() => carregar(raiz), /esquecida\/projeto\.json: arquivo não encontrado/);
});

test('o número de etapas por stack é livre, mas não pode ser zero', () => {
  assert.equal(carregar(um(p => p.stacks[0].steps.pop()))[0].stacks[0].steps.length, 2);
  assert.throws(() => carregar(um(p => { p.stacks[0].steps = []; })), /a\/01-s: .*ao menos 1 etapa/);
});

test('etapa sem why, sem arquivos ou com pouca sintaxe: erro dizendo a etapa', () => {
  for (const [campo, valor] of [['why', ''], ['files', {}], ['syntax', [{ term: 'x', text: 'y' }]]]) {
    assert.throws(() => carregar(um(p => { p.stacks[0].steps[1][campo] = valor; })), /a\/01-s\/02-e/, campo);
  }
});

test('arquivo listado no etapa.json que não existe: erro', () => {
  const raiz = um(p => {});
  writeFileSync(join(raiz, 'a', '01-s', '01-e', 'etapa.json'), JSON.stringify({ ...etapa(1), files: ['api/A.cs', 'api/Falta.cs'] }));
  assert.throws(() => carregar(raiz), /falta o arquivo files\/api\/Falta\.cs/);
});

test('arquivo em files/ que não está na lista: erro (evita lição esquecida)', () => {
  const raiz = um(p => {});
  writeFileSync(join(raiz, 'a', '01-s', '01-e', 'files', 'api', 'Solto.cs'), 'x');
  assert.throws(() => carregar(raiz), /files\/api\/Solto\.cs existe mas não está na lista/);
});

test('caminho de arquivo que sai da pasta ou é absoluto: erro', () => {
  for (const c of ['../etapa.json', '/etc/passwd', 'api/../../etapa.json']) {
    const raiz = um(p => {});
    writeFileSync(join(raiz, 'a', '01-s', '01-e', 'etapa.json'), JSON.stringify({ ...etapa(1), files: [c] }));
    assert.throws(() => carregar(raiz), /caminho de arquivo inválido/, c);
  }
});

test('títulos de etapa repetidos: erro (o ✓ e o rascunho usam o título)', () => {
  assert.throws(() => carregar(um(p => { p.stacks[0].steps[1].title = 'Etapa 1'; })), /títulos de etapa repetidos/);
});

test('id de stack repetido dentro do projeto: erro', () => {
  assert.throws(() => carregar(um(p => p.stacks.push(JSON.parse(JSON.stringify(p.stacks[0]))))), /id de stack "s" está repetido/);
});
