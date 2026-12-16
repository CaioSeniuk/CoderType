// Compila o C# das lições a cada etapa, na ordem do curso (etapa N de todas as stacks antes da N+1).
// Lento (um dotnet build por etapa) e precisa do .NET SDK e de acesso ao NuGet: por isso fica fora do "npm test".
// Rodar: npm run test:dotnet
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { carregar } = require('../dist/projetos');

const dotnet = (args, cwd) => spawnSync('dotnet', args, { cwd, encoding: 'utf8' });
const semDotnet = dotnet(['--version']).status !== 0 && 'dotnet não instalado';

test('o projeto .NET das lições compila em cada etapa', { skip: semDotnet, timeout: 600000 }, t => {
  const raiz = mkdtempSync(join(tmpdir(), 'coder-dotnet-'));
  t.after(() => rmSync(raiz, { recursive: true, force: true }));
  // O projeto base (csproj) não faz parte das lições
  assert.equal(dotnet(['new', 'web', '-o', 'api', '--no-restore'], raiz).status, 0, 'dotnet new');
  rmSync(join(raiz, 'api', 'Program.cs'));
  for (const pacote of ['Microsoft.EntityFrameworkCore.Sqlite', 'Microsoft.EntityFrameworkCore.Design']) {
    const r = dotnet(['add', 'api', 'package', pacote, '--version', '10.*'], raiz);
    assert.equal(r.status, 0, 'dotnet add ' + pacote + '\n' + r.stdout + r.stderr);
  }

  const [projeto] = carregar(join(__dirname, '..', 'projects'));
  const maior = Math.max(...projeto.stacks.map(s => s.steps.length));
  let temPrograma = false, construidas = 0;
  for (let i = 0; i < maior; i++) {
    for (const stack of projeto.stacks) {
      const etapa = stack.steps[i];
      const cs = etapa?.files.filter(f => /^api\/.+\.cs$/.test(f.path)) ?? [];
      if (!cs.length) continue;
      for (const f of cs) {
        mkdirSync(dirname(join(raiz, f.path)), { recursive: true });
        writeFileSync(join(raiz, f.path), f.code + '\n');
        temPrograma ||= f.path === 'api/Program.cs';
      }
      if (!temPrograma) continue; // sem Program.cs ainda não há ponto de entrada (erro CS5001, esperado)
      const r = dotnet(['build', 'api', '--nologo', '-v', 'q'], raiz);
      assert.equal(r.status, 0, stack.id + '/' + (i + 1) + ' ' + etapa.title + '\n' + r.stdout.split('\n').filter(l => l.includes('error')).slice(0, 5).join('\n'));
      construidas++;
    }
  }
  assert.ok(construidas >= 10, 'poucas etapas compiladas: ' + construidas);
});
