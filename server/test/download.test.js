const test = require('node:test');
// validation errors are bilingual; these tests check the pt-BR text
const pt = re => e => (assert.match(typeof e.in === 'function' ? e.in('pt-BR') : e.message, re), true);
const assert = require('node:assert');
const { inflateRawSync, crc32 } = require('node:zlib');
const { criarZip, lerZip: lerZipDoServidor } = require('../dist/download');
const { arquivosDoProjeto } = require('../dist/domain/project-files');

const etapa = (...files) => ({ files: files.map(([path, code]) => ({ path, code })) });
const projeto = {
  base: [{ path: 'api/api.csproj', code: '<Project/>\n' }, { path: 'README.md', code: 'base' }],
  stacks: [
    { id: 'a', steps: [etapa(['api/X.cs', 'v1']), etapa(['api/X.cs', 'v2'], ['api/Y.cs', 'y']), etapa(['api/X.cs', 'v3'])] },
    { id: 'b', steps: [etapa(['api/X.cs', 'b1']), etapa(['terminal.sh', 'dotnet run'], ['api/README.md', 'sobrescreve'])] }
  ]
};

function lerZip(zip) {
  const fim = zip.length - 22;
  assert.equal(zip.readUInt32LE(fim), 0x06054b50);
  const total = zip.readUInt16LE(fim + 10);
  let c = zip.readUInt32LE(fim + 16);
  const saida = {};
  for (let i = 0; i < total; i++) {
    assert.equal(zip.readUInt32LE(c), 0x02014b50);
    const crc = zip.readUInt32LE(c + 16), tam = zip.readUInt32LE(c + 20), nomeLen = zip.readUInt16LE(c + 28);
    const local = zip.readUInt32LE(c + 42);
    const nome = zip.toString('utf8', c + 46, c + 46 + nomeLen);
    assert.equal(zip.readUInt32LE(local), 0x04034b50);
    const ini = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const dados = inflateRawSync(zip.subarray(ini, ini + tam));
    assert.equal(crc32(dados), crc);
    saida[nome] = dados.toString('utf8');
    c += 46 + nomeLen;
  }
  return saida;
}

test('arquivosDoProjeto: vale a versão mais recente na ordem do curso (etapa N de todas as trilhas antes da N+1)', () => {
  const m = Object.fromEntries(arquivosDoProjeto(projeto).map(e => [e.path, e.conteudo]));
  assert.equal(m['api/X.cs'], 'v3\n');
  assert.equal(m['api/Y.cs'], 'y\n');
});

test('arquivosDoProjeto: arquivos-base entram, a lição sobrescreve a base e o que não tem pasta (terminal.sh) fica de fora', () => {
  const m = Object.fromEntries(arquivosDoProjeto(projeto).map(e => [e.path, e.conteudo]));
  assert.equal(m['api/api.csproj'], '<Project/>\n');
  assert.equal(m['README.md'], 'base');
  assert.equal(m['api/README.md'], 'sobrescreve\n');
  assert.equal('terminal.sh' in m, false);
});

test('arquivosDoProjeto: ordenado por caminho e sem base também funciona', () => {
  const ps = arquivosDoProjeto({ stacks: projeto.stacks }).map(e => e.path);
  assert.deepEqual(ps, [...ps].sort((a, b) => a.localeCompare(b)));
});

test('criarZip: o arquivo gerado é lido de volta com o mesmo conteúdo (acentos, linhas vazias, arquivo vazio)', () => {
  const entradas = [{ path: 'a/Ação.cs', conteudo: 'olá\n\nmundo\n' }, { path: 'b.txt', conteudo: '' }, { path: 'c/d/e.ts', conteudo: 'x'.repeat(50000) }];
  assert.deepEqual(lerZip(criarZip(entradas)), Object.fromEntries(entradas.map(e => [e.path, e.conteudo])));
});

test('lerZip: lê o que criarZip escreve, ignora lixo de Finder e recusa caminho fora da pasta', () => {
  const lido = lerZipDoServidor(criarZip([{ path: 'a/b.txt', conteudo: 'olá' }, { path: '__MACOSX/x', conteudo: '' }, { path: '.DS_Store', conteudo: '' }]));
  assert.deepEqual(lido, [{ path: 'a/b.txt', conteudo: 'olá' }]);
  assert.throws(() => lerZipDoServidor(criarZip([{ path: '../fora.txt', conteudo: 'x' }])), pt(/caminho inválido/));
  assert.throws(() => lerZipDoServidor(Buffer.from('não é zip')), pt(/zip/));
  const bomba = criarZip(Array.from({ length: 20 }, (_, i) => ({ path: i + '.txt', conteudo: 'a'.repeat(1_000_000) })));
  assert.ok(bomba.length < 100_000);
  assert.throws(() => lerZipDoServidor(bomba), pt(/zip:/));
});
