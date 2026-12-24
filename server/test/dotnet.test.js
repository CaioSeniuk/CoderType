const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { carregar } = require('../dist/projects');

const dotnet = (args, cwd) => spawnSync('dotnet', args, { cwd, encoding: 'utf8' });
const noDotnet = dotnet(['--version']).status !== 0 && 'dotnet is not installed';

test('the .NET project of the lessons compiles after every step', { skip: noDotnet, timeout: 600000 }, t => {
  const root = mkdtempSync(join(tmpdir(), 'coder-dotnet-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.equal(dotnet(['new', 'web', '-o', 'api', '--no-restore'], root).status, 0, 'dotnet new');
  rmSync(join(root, 'api', 'Program.cs'));
  for (const pkg of ['Microsoft.EntityFrameworkCore.Sqlite', 'Microsoft.EntityFrameworkCore.Design']) {
    const r = dotnet(['add', 'api', 'package', pkg, '--version', '10.*'], root);
    assert.equal(r.status, 0, 'dotnet add ' + pkg + '\n' + r.stdout + r.stderr);
  }

  const [project] = carregar(join(__dirname, '..', 'projects'));
  const longest = Math.max(...project.stacks.map(s => s.steps.length));
  let hasProgram = false, built = 0;
  for (let i = 0; i < longest; i++) {
    for (const stack of project.stacks) {
      const step = stack.steps[i];
      const cs = step?.files.filter(f => /^api\/.+\.cs$/.test(f.path)) ?? [];
      if (!cs.length) continue;
      for (const f of cs) {
        mkdirSync(dirname(join(root, f.path)), { recursive: true });
        writeFileSync(join(root, f.path), f.code + '\n');
        hasProgram ||= f.path === 'api/Program.cs';
      }
      if (!hasProgram) continue;
      const r = dotnet(['build', 'api', '--nologo', '-v', 'q'], root);
      assert.equal(r.status, 0, stack.id + '/' + (i + 1) + ' ' + step.title + '\n' + r.stdout.split('\n').filter(l => l.includes('error')).slice(0, 5).join('\n'));
      built++;
    }
  }
  assert.ok(built >= 10, 'too few steps compiled: ' + built);
});
