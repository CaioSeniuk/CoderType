// A file of a project, as it travels in a ZIP or comes out of the YAML import.
export interface ZipEntry {
  path: string;
  conteudo: string;
}

// Limits of an imported project once opened: a small ZIP, or a YAML with aliases, can grow to gigabytes.
export const MAX_ENTRADAS = 500;
export const MAX_TOTAL = 10_000_000;

/** A path that stays inside the project folder. */
export const caminhoSeguro = (c: string): boolean =>
  c !== '' && !c.startsWith('/') && !/[\\\0]/.test(c) && !c.split('/').includes('..');

// Course order: step N of every track before step N + 1 (the site's "next step" follows the same order).
export function arquivosDoProjeto(p: any): ZipEntry[] {
  const arquivos = new Map<string, string>();
  for (const f of p.base ?? []) arquivos.set(f.path, f.code);
  const maior = Math.max(...p.stacks.map((s: any) => s.steps.length));
  for (let i = 0; i < maior; i++) {
    for (const s of p.stacks) {
      for (const f of s.steps[i]?.files ?? []) {
        if (f.path.includes('/')) arquivos.set(f.path, f.code + '\n');
      }
    }
  }
  return [...arquivos].map(([path, conteudo]) => ({ path, conteudo })).sort((a, b) => a.path.localeCompare(b.path));
}
