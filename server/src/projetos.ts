import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function exigir(ok: unknown, onde: string, regra: string): asserts ok {
  if (!ok) throw new Error(onde + ': ' + regra);
}

// Cada arquivo .json da pasta é um projeto. No JSON, "code" é uma lista de linhas
// (mais fácil de ler e editar); aqui vira o texto que o front-end espera.
// Lição mal formada derruba o servidor na partida, dizendo o arquivo, a stack e a etapa.
export function carregar(pasta: string) {
  const ids = new Set<string>();
  return readdirSync(pasta)
    .filter(nome => nome.endsWith('.json'))
    .sort()
    .map(nome => {
      let p: any;
      try {
        p = JSON.parse(readFileSync(join(pasta, nome), 'utf8'));
      } catch (e) {
        throw new Error(nome + ': JSON inválido (' + (e as Error).message + ')');
      }
      exigir(p.id && p.name && Array.isArray(p.stacks) && p.stacks.length, nome, 'o projeto precisa de id, name e ao menos uma stack');
      exigir(!ids.has(p.id), nome, 'o id "' + p.id + '" já é usado por outro projeto');
      ids.add(p.id);

      const stackIds = new Set<string>();
      for (const stack of p.stacks) {
        const onde = nome + ' / ' + (stack.name ?? stack.id ?? '?');
        exigir(stack.id && stack.name && stack.area, onde, 'a stack precisa de id, name e area');
        exigir(!stackIds.has(stack.id), onde, 'o id de stack "' + stack.id + '" está repetido');
        stackIds.add(stack.id);
        exigir(Array.isArray(stack.steps) && stack.steps.length === 10, onde, 'cada stack precisa de exatamente 10 etapas');
        // O ✓ e o rascunho de cada etapa são guardados pelo título
        exigir(new Set(stack.steps.map((e: any) => e.title)).size === 10, onde, 'há títulos de etapa repetidos');

        stack.steps.forEach((e: any, i: number) => {
          const etapa = onde + ' / etapa ' + (i + 1);
          exigir(e.title && e.why && e.explain && e.checkpoint, etapa, 'a etapa precisa de title, why, explain e checkpoint');
          exigir(Array.isArray(e.syntax) && e.syntax.length >= 3, etapa, 'a etapa precisa de ao menos 3 itens em syntax');
          exigir(Array.isArray(e.files) && e.files.length, etapa, 'a etapa precisa de ao menos 1 arquivo em files');
          for (const arquivo of e.files) {
            exigir(arquivo.path && Array.isArray(arquivo.code), etapa, 'cada arquivo precisa de path e code (lista de linhas)');
            arquivo.code = arquivo.code.join('\n');
          }
        });
      }
      return p;
    });
}

export const projects = carregar(join(__dirname, '..', 'projects'));
