import test from 'node:test';
import assert from 'node:assert';
import { montarArquivos } from '../src/app/file-tree/arquivos.ts';

const st = (id: string, ...steps: string[][]) => ({ id, name: id, area: 'A', steps: steps.map((fs, i) => ({ title: id + i, why: '', explain: '', checkpoint: '', syntax: [], files: fs.map(path => ({ path, code: '' })) })) });
const project: any = {
  id: 'p', name: 'P', description: '', resumo: '',
  stacks: [
    st('a', ['api/Models/X.cs'], ['api/Program.cs'], ['api/Program.cs', 'api/Services/S.cs']),
    st('b', ['terminal.sh', 'app/[id]/café.tsx'], ['web/src/app.ts'], [])
  ]
};
const find = (ls: any[], c: string) => ls.find(l => l.caminho === c);

test('a file of an earlier step is "feito" (done) and links to the step where it was typed', () => {
  const ls = montarArquivos(project, 'a', 2);
  assert.equal(find(ls, 'api/Models/X.cs').estado, 'feito');
  assert.deepEqual(find(ls, 'api/Models/X.cs').link, ['/projeto', 'p', 'a', 1]);
});

test('a file of the open step is "atual" (current) and links to it', () => {
  const ls = montarArquivos(project, 'a', 2);
  assert.equal(find(ls, 'api/Program.cs').estado, 'atual');
  assert.deepEqual(find(ls, 'api/Program.cs').link, ['/projeto', 'p', 'a', 2]);
});

test('a file typed again in several steps links to the latest one so far', () => {
  assert.deepEqual(find(montarArquivos(project, 'a', 3), 'api/Program.cs').link, ['/projeto', 'p', 'a', 3]);
  assert.deepEqual(find(montarArquivos(project, 'b', 2), 'api/Program.cs').link, ['/projeto', 'p', 'a', 2]);
});

test('a file that only appears later is "futuro" (future) and links to its first step', () => {
  const ls = montarArquivos(project, 'a', 1);
  assert.equal(find(ls, 'api/Services/S.cs').estado, 'futuro');
  assert.deepEqual(find(ls, 'api/Services/S.cs').link, ['/projeto', 'p', 'a', 3]);
});

test('the course order holds between tracks: b/2 comes before a/3', () => {
  assert.equal(find(montarArquivos(project, 'b', 2), 'api/Services/S.cs').estado, 'futuro');
  assert.equal(find(montarArquivos(project, 'b', 2), 'web/src/app.ts').estado, 'atual');
});

test('shows the same files as the download: any name inside a folder, nothing without one', () => {
  const ls = montarArquivos(project, 'a', 1);
  assert.equal(find(ls, 'terminal.sh'), undefined);
  assert.equal(find(ls, 'app/[id]/café.tsx').nivel, 2);
});

test('folders come before files, indented, and only the folder of the current file opens by itself', () => {
  const ls = montarArquivos(project, 'a', 2);
  assert.deepEqual(ls.filter(l => l.nivel === 1).map(l => l.nome), ['Models', 'Services', 'Program.cs', '[id]', 'src']);
  assert.equal(find(ls, 'api').temAtual, true);
  assert.equal(find(ls, 'api/Models').temAtual, false);
  assert.equal(find(ls, 'web').temAtual, false);
  assert.ok(ls.findIndex(l => l.nome === 'Models') < ls.findIndex(l => l.nome === 'Program.cs'));
});

test('projectRoute decodes the id, so projects with spaces or accents are found (#4)', async () => {
  const { projectRoute } = await import('../src/app/file-tree/arquivos.ts');
  assert.deepEqual(projectRoute('/projeto/My%20Project'), { id: 'My Project', stackId: undefined, numero: undefined });
  assert.deepEqual(projectRoute('/projeto/caf%C3%A9/b%20ase/2?x=1'), { id: 'café', stackId: 'b ase', numero: 2 });
  assert.equal(projectRoute('/'), null);
});
