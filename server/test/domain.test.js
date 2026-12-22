// The rules alone, with an in-memory source: no disk, no server.
const test = require('node:test');
const assert = require('node:assert');
const { carregar, semPastaRaiz, exigirIdNovo } = require('../dist/domain/project');
const { entradasDoYaml, ondeNoYaml } = require('../dist/domain/yaml-import');

const YAML = `id: p
name: P
base: {README.md: base}
trilhas:
  - id: t
    name: T
    area: A
    etapas:
      - title: x
        why: w
        explain: e
        checkpoint: c
        syntax: [{term: a, text: b}, {term: c, text: d}, {term: e, text: f}]
        files: {src/a.txt: "hello\\r\\n"}
`;

// entries held in memory under a project folder
function memoria(entradas) {
  const arquivos = new Map(entradas.map(e => ['p/' + e.path, e.conteudo]));
  const dentro = path => [...arquivos.keys()].filter(c => path === '' || c.startsWith(path + '/')).map(c => c.slice(path ? path.length + 1 : 0));
  return {
    dirs: path => [...new Set(dentro(path).filter(c => c.includes('/')).map(c => c.split('/')[0]))],
    files: dentro,
    exists: path => arquivos.has(path) || dentro(path).length > 0,
    read: path => arquivos.get(path)
  };
}

test('a project loads from memory, with base files outside the listing', () => {
  const [p] = carregar(memoria(entradasDoYaml(YAML)));
  assert.deepEqual(p.stacks[0].steps[0].files, [{ path: 'src/a.txt', code: 'hello' }]);
  assert.deepEqual(p.base, [{ path: 'README.md', code: 'base' }]);
  assert.ok(!Object.keys(p).includes('base'));
});

test('rules fail without touching the disk', () => {
  const semArquivo = entradasDoYaml(YAML).filter(e => !e.path.endsWith('a.txt.txt'));
  assert.throws(() => carregar(memoria(semArquivo)), { key: 'missingFile' });
  assert.throws(() => exigirIdNovo('!!', false), { key: 'idChars' });
  assert.throws(() => exigirIdNovo('p', true), { key: 'idExists' });
});

test('a single root folder is removed, and YAML positions replace generated folders', () => {
  assert.deepEqual(semPastaRaiz([{ path: 'x/desafio.yml', conteudo: '' }]), [{ path: 'desafio.yml', conteudo: '' }]);
  assert.throws(() => semPastaRaiz([{ path: 'a.txt', conteudo: '' }]), { key: 'noDesafio' });
  assert.equal(ondeNoYaml('zip/p/001/002'), 'yaml/trilhas[0].etapas[1]');
});
