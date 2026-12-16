import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';

function exigir(ok: unknown, onde: string, regra: string): asserts ok {
  if (!ok) throw new Error(onde + ': ' + regra);
}

const subpastas = (pasta: string) =>
  readdirSync(pasta, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();

function lerJson(arquivo: string, onde: string): any {
  exigir(existsSync(arquivo), onde, 'arquivo não encontrado');
  try {
    return JSON.parse(readFileSync(arquivo, 'utf8'));
  } catch (e) {
    throw new Error(onde + ': JSON inválido (' + (e as Error).message + ')');
  }
}

// Todos os arquivos de uma pasta, com caminho relativo e barras "/" (como o caminho dentro do projeto)
function listar(pasta: string, base = pasta): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap(d =>
    d.isDirectory() ? listar(join(pasta, d.name), base) : [relative(base, join(pasta, d.name)).split(sep).join('/')]);
}

// Estrutura: projects/<projeto>/projeto.json, <NN-stack>/stack.json, <NN-etapa>/etapa.json e <etapa>/files/<caminho real>.
// A ordem vem do prefixo numérico das pastas; a ordem dos arquivos da etapa, da lista "files" do etapa.json.
// Lição mal formada derruba o servidor na partida, dizendo a pasta, a stack e a etapa.
export function carregar(pasta: string) {
  const ids = new Set<string>();
  return subpastas(pasta).map(dirProjeto => {
    const base = join(pasta, dirProjeto);
    const p = lerJson(join(base, 'projeto.json'), dirProjeto + '/projeto.json');
    exigir(p.id && p.name, dirProjeto, 'projeto.json precisa de id e name');
    exigir(!ids.has(p.id), dirProjeto, 'o id "' + p.id + '" já é usado por outro projeto');
    ids.add(p.id);

    const dirStacks = subpastas(base);
    exigir(dirStacks.length, dirProjeto, 'o projeto precisa de ao menos uma stack (pasta com stack.json)');
    const stackIds = new Set<string>();
    const stacks = dirStacks.map(dirStack => {
      const onde = dirProjeto + '/' + dirStack;
      const stack = lerJson(join(base, dirStack, 'stack.json'), onde + '/stack.json');
      exigir(stack.id && stack.name && stack.area, onde, 'stack.json precisa de id, name e area');
      exigir(!stackIds.has(stack.id), onde, 'o id de stack "' + stack.id + '" está repetido');
      stackIds.add(stack.id);

      const dirEtapas = subpastas(join(base, dirStack));
      exigir(dirEtapas.length, onde, 'cada stack precisa de ao menos 1 etapa');
      const steps = dirEtapas.map(dirEtapa => {
        const ondeEtapa = onde + '/' + dirEtapa;
        const pastaEtapa = join(base, dirStack, dirEtapa);
        const e = lerJson(join(pastaEtapa, 'etapa.json'), ondeEtapa + '/etapa.json');
        exigir(e.title && e.why && e.explain && e.checkpoint, ondeEtapa, 'a etapa precisa de title, why, explain e checkpoint');
        exigir(Array.isArray(e.syntax) && e.syntax.length >= 3, ondeEtapa, 'a etapa precisa de ao menos 3 itens em syntax');
        exigir(Array.isArray(e.files) && e.files.length, ondeEtapa, 'a etapa precisa de ao menos 1 arquivo em files');

        const files = e.files.map((caminho: unknown) => {
          exigir(typeof caminho === 'string' && caminho && !isAbsolute(caminho) && !caminho.split('/').includes('..'), ondeEtapa,
            'caminho de arquivo inválido: ' + JSON.stringify(caminho));
          const arquivo = join(pastaEtapa, 'files', caminho);
          exigir(existsSync(arquivo), ondeEtapa, 'falta o arquivo files/' + caminho);
          // CRLF vira LF e some a quebra de linha final que os editores acrescentam
          return { path: caminho, code: readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '') };
        });
        exigir(new Set(e.files).size === e.files.length, ondeEtapa, 'há arquivos repetidos em files');
        const solto = listar(join(pastaEtapa, 'files')).find(c => !e.files.includes(c));
        exigir(!solto, ondeEtapa, 'files/' + solto + ' existe mas não está na lista "files" do etapa.json');
        return { ...e, files };
      });
      // O ✓ e o rascunho de cada etapa são guardados pelo título
      exigir(new Set(steps.map(s => s.title)).size === steps.length, onde, 'há títulos de etapa repetidos');
      return { ...stack, steps };
    });
    return { ...p, stacks };
  });
}

export const projects = carregar(join(__dirname, '..', 'projects'));
