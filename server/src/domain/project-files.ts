// A file of a project, as it travels in a ZIP or comes out of the YAML import.
export interface ZipEntry {
  path: string;
  conteudo: string;
}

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
