const test = require('node:test');
const assert = require('node:assert');
const { inflateRawSync, crc32 } = require('node:zlib');
const { criarZip, lerZip } = require('../dist/download');
const { arquivosDoProjeto } = require('../dist/domain/project-files');

const step = (...files) => ({ files: files.map(([path, code]) => ({ path, code })) });
const project = {
  base: [{ path: 'api/api.csproj', code: '<Project/>\n' }, { path: 'README.md', code: 'base' }],
  stacks: [
    { id: 'a', steps: [step(['api/X.cs', 'v1']), step(['api/X.cs', 'v2'], ['api/Y.cs', 'y']), step(['api/X.cs', 'v3'])] },
    { id: 'b', steps: [step(['api/X.cs', 'b1']), step(['terminal.sh', 'dotnet run'], ['api/README.md', 'overrides'])] }
  ]
};

function readZip(zip) {
  const end = zip.length - 22;
  assert.equal(zip.readUInt32LE(end), 0x06054b50);
  const total = zip.readUInt16LE(end + 10);
  let c = zip.readUInt32LE(end + 16);
  const out = {};
  for (let i = 0; i < total; i++) {
    assert.equal(zip.readUInt32LE(c), 0x02014b50);
    const crc = zip.readUInt32LE(c + 16), size = zip.readUInt32LE(c + 20), nameLength = zip.readUInt16LE(c + 28);
    const local = zip.readUInt32LE(c + 42);
    const name = zip.toString('utf8', c + 46, c + 46 + nameLength);
    assert.equal(zip.readUInt32LE(local), 0x04034b50);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = inflateRawSync(zip.subarray(start, start + size));
    assert.equal(crc32(data), crc);
    out[name] = data.toString('utf8');
    c += 46 + nameLength;
  }
  return out;
}

test('arquivosDoProjeto: the latest version in course order wins (step N of every track before step N + 1)', () => {
  const m = Object.fromEntries(arquivosDoProjeto(project).map(e => [e.path, e.conteudo]));
  assert.equal(m['api/X.cs'], 'v3\n');
  assert.equal(m['api/Y.cs'], 'y\n');
});

test('arquivosDoProjeto: base files are included, a lesson overrides the base, and a file outside any folder (terminal.sh) is left out', () => {
  const m = Object.fromEntries(arquivosDoProjeto(project).map(e => [e.path, e.conteudo]));
  assert.equal(m['api/api.csproj'], '<Project/>\n');
  assert.equal(m['README.md'], 'base');
  assert.equal(m['api/README.md'], 'overrides\n');
  assert.equal('terminal.sh' in m, false);
});

test('arquivosDoProjeto: sorted by path, and works without a base', () => {
  const ps = arquivosDoProjeto({ stacks: project.stacks }).map(e => e.path);
  assert.deepEqual(ps, [...ps].sort((a, b) => a.localeCompare(b)));
});

test('criarZip: the file is read back with the same content (accents, blank lines, empty file)', () => {
  const entries = [{ path: 'a/Café.cs', conteudo: 'héllo\n\nworld\n' }, { path: 'b.txt', conteudo: '' }, { path: 'c/d/e.ts', conteudo: 'x'.repeat(50000) }];
  assert.deepEqual(readZip(criarZip(entries)), Object.fromEntries(entries.map(e => [e.path, e.conteudo])));
});

test('lerZip: reads what criarZip writes, ignores Finder leftovers and refuses a path outside the folder', () => {
  const read = lerZip(criarZip([{ path: 'a/b.txt', conteudo: 'héllo' }, { path: '__MACOSX/x', conteudo: '' }, { path: '.DS_Store', conteudo: '' }]));
  assert.deepEqual(read, [{ path: 'a/b.txt', conteudo: 'héllo' }]);
  assert.throws(() => lerZip(criarZip([{ path: '../outside.txt', conteudo: 'x' }])), /invalid path/);
  assert.throws(() => lerZip(Buffer.from('not a zip')), /zip/);
  const bomb = criarZip(Array.from({ length: 20 }, (_, i) => ({ path: i + '.txt', conteudo: 'a'.repeat(1_000_000) })));
  assert.ok(bomb.length < 100_000);
  assert.throws(() => lerZip(bomb), /zip:/);
});
