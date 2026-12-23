import test from 'node:test';
import assert from 'node:assert';
import { montarArquivos } from '../src/app/file-tree/arquivos.ts';

const st = (id: string, ...passos: string[][]) => ({ id, name: id, area: 'A', steps: passos.map((fs, i) => ({ title: id + i, why: '', explain: '', checkpoint: '', syntax: [], files: fs.map(path => ({ path, code: '' })) })) });
const proj: any = {
  id: 'p', name: 'P', description: '', resumo: '',
  stacks: [
    st('a', ['api/Models/X.cs'], ['api/Program.cs'], ['api/Program.cs', 'api/Services/S.cs']),
    st('b', ['terminal.sh', 'app/[id]/página.tsx'], ['web/src/app.ts'], [])
  ]
};
const achar = (ls: any[], c: string) => ls.find(l => l.caminho === c);

test('arquivo de etapa passada é "feito" e aponta para a etapa onde foi digitado', () => {
  const ls = montarArquivos(proj, 'a', 2);
  assert.equal(achar(ls, 'api/Models/X.cs').estado, 'feito');
  assert.deepEqual(achar(ls, 'api/Models/X.cs').link, ['/projeto', 'p', 'a', 1]);
});

test('arquivo da etapa aberta é "atual" e aponta para ela', () => {
  const ls = montarArquivos(proj, 'a', 2);
  assert.equal(achar(ls, 'api/Program.cs').estado, 'atual');
  assert.deepEqual(achar(ls, 'api/Program.cs').link, ['/projeto', 'p', 'a', 2]);
});

test('arquivo refeito em várias etapas aponta para a mais recente até aqui', () => {
  assert.deepEqual(achar(montarArquivos(proj, 'a', 3), 'api/Program.cs').link, ['/projeto', 'p', 'a', 3]);
  assert.deepEqual(achar(montarArquivos(proj, 'b', 2), 'api/Program.cs').link, ['/projeto', 'p', 'a', 2]);
});

test('arquivo que só aparece adiante é "futuro" e aponta para a primeira etapa dele', () => {
  const ls = montarArquivos(proj, 'a', 1);
  assert.equal(achar(ls, 'api/Services/S.cs').estado, 'futuro');
  assert.deepEqual(achar(ls, 'api/Services/S.cs').link, ['/projeto', 'p', 'a', 3]);
});

test('a ordem do curso vale entre stacks: b/2 ainda não chegou em a/3', () => {
  assert.equal(achar(montarArquivos(proj, 'b', 2), 'api/Services/S.cs').estado, 'futuro');
  assert.equal(achar(montarArquivos(proj, 'b', 2), 'web/src/app.ts').estado, 'atual');
});

test('shows the same files as the download: any name inside a folder, nothing without one', () => {
  const ls = montarArquivos(proj, 'a', 1);
  assert.equal(achar(ls, 'terminal.sh'), undefined);
  assert.equal(achar(ls, 'app/[id]/página.tsx').nivel, 2);
});

test('pastas vêm antes dos arquivos, com recuo, e só a pasta do arquivo atual abre sozinha', () => {
  const ls = montarArquivos(proj, 'a', 2);
  assert.deepEqual(ls.filter(l => l.nivel === 1).map(l => l.nome), ['Models', 'Services', 'Program.cs', '[id]', 'src']);
  assert.equal(achar(ls, 'api').temAtual, true);
  assert.equal(achar(ls, 'api/Models').temAtual, false);
  assert.equal(achar(ls, 'web').temAtual, false);
  assert.ok(ls.findIndex(l => l.nome === 'Models') < ls.findIndex(l => l.nome === 'Program.cs'));
});

test('projectRoute decodes the id, so projects with spaces or accents are found (#4)', async () => {
  const { projectRoute } = await import('../src/app/file-tree/arquivos.ts');
  assert.deepEqual(projectRoute('/projeto/Meu%20Projeto'), { id: 'Meu Projeto', stackId: undefined, numero: undefined });
  assert.deepEqual(projectRoute('/projeto/l%C3%B3gica/b%20ase/2?x=1'), { id: 'lógica', stackId: 'b ase', numero: 2 });
  assert.equal(projectRoute('/'), null);
});
