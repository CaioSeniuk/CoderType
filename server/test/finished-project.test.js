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
  const root = mkdtempSync(join(tmpdir(), 'coder-zip-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const store = carregar(join(__dirname, '..', 'projects')).find(p => p.id === 'loja');
  for (const { path, conteudo } of arquivosDoProjeto(store)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), conteudo);
  }
  const run = (folder, command, ...args) => {
    const r = spawnSync(command, args, { cwd: join(root, folder), encoding: 'utf8', env: { ...process.env, NG_CLI_ANALYTICS: 'false' } });
    assert.equal(r.status, 0, `${command} ${args.join(' ')}\n${r.error ?? ''}${r.stdout}${r.stderr}`.slice(0, 4000));
  };
  run('api', 'dotnet', 'build', '--nologo', '-v', 'q');
  run('web', 'npm', 'install', '--ignore-scripts', '--no-audit', '--no-fund');
  run('web', 'npm', 'run', 'build');
});
