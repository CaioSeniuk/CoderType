// The product's promise: the ZIP of a finished project builds. Needs the .NET SDK and downloads packages.
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { carregar } = require('../dist/projects');
const { arquivosDoProjeto } = require('../dist/domain/project-files');

test('the finished project builds: API and site', { timeout: 600_000 }, t => {
  const raiz = mkdtempSync(join(tmpdir(), 'coder-zip-'));
  t.after(() => rmSync(raiz, { recursive: true, force: true }));
  const loja = carregar(join(__dirname, '..', 'projects')).find(p => p.id === 'loja');
  for (const { path, conteudo } of arquivosDoProjeto(loja)) {
    mkdirSync(dirname(join(raiz, path)), { recursive: true });
    writeFileSync(join(raiz, path), conteudo);
  }
  const rodar = (pasta, comando, ...args) => {
    const r = spawnSync(comando, args, { cwd: join(raiz, pasta), encoding: 'utf8', env: { ...process.env, NG_CLI_ANALYTICS: 'false' } });
    assert.equal(r.status, 0, `${comando} ${args.join(' ')}\n${r.error ?? ''}${r.stdout}${r.stderr}`.slice(0, 4000));
  };
  rodar('api', 'dotnet', 'build', '--nologo', '-v', 'q');
  rodar('web', 'npm', 'install', '--ignore-scripts', '--no-audit', '--no-fund');
  rodar('web', 'npm', 'run', 'build');
});
