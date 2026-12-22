import type { Project } from '../core/models';

export interface TreeRow {
  caminho: string;
  nome: string;
  nivel: number;
  dir: boolean;
  temAtual: boolean;
  estado?: 'atual' | 'feito' | 'futuro';
  link?: (string | number)[];
}

const ehArquivo = (c: string) => /^[\w.-]+(\/[\w.-]+)+$/.test(c);

export function montarArquivos(p: Project, stackId: string, etapa: number): TreeRow[] {
  const pos = (e: number, t: number) => e * p.stacks.length + t;
  const atual = pos(etapa - 1, p.stacks.findIndex(s => s.id === stackId));
  const donos = new Map<string, { pos: number; link: (string | number)[] }[]>();
  p.stacks.forEach((st, t) => st.steps.forEach((e, i) => e.files.forEach(f => {
    if (!ehArquivo(f.path)) return;
    if (!donos.has(f.path)) donos.set(f.path, []);
    donos.get(f.path)!.push({ pos: pos(i, t), link: ['/projeto', p.id, st.id, i + 1] });
  })));

  interface No { filhos: Map<string, No>; arquivo?: Pick<TreeRow, 'estado' | 'link'> }
  const raiz: No = { filhos: new Map() };
  for (const [caminho, lista] of donos) {
    lista.sort((a, b) => a.pos - b.pos);
    const ate = lista.filter(d => d.pos <= atual);
    const dono = ate.at(-1) ?? lista[0];
    let no = raiz;
    for (const parte of caminho.split('/')) {
      if (!no.filhos.has(parte)) no.filhos.set(parte, { filhos: new Map() });
      no = no.filhos.get(parte)!;
    }
    let estado: 'futuro' | 'atual' | 'feito' = dono.pos === atual ? 'atual' : 'feito';
    if (!ate.length) estado = 'futuro';
    no.arquivo = { link: dono.link, estado };
  }

  const linhas: TreeRow[] = [];
  const andar = (no: No, caminho: string, nivel: number): boolean => {
    const nomes = [...no.filhos.keys()].sort((a, b) =>
      Number(no.filhos.get(b)!.filhos.size > 0) - Number(no.filhos.get(a)!.filhos.size > 0) || a.localeCompare(b));
    let algum = false;
    for (const nome of nomes) {
      const filho = no.filhos.get(nome)!, c = caminho ? caminho + '/' + nome : nome;
      if (filho.arquivo) {
        linhas.push({ caminho: c, nome, nivel, dir: false, temAtual: false, ...filho.arquivo });
        algum ||= filho.arquivo.estado === 'atual';
      } else {
        const i = linhas.push({ caminho: c, nome, nivel, dir: true, temAtual: false }) - 1;
        if (andar(filho, c, nivel + 1)) { linhas[i].temAtual = true; algum = true; }
      }
    }
    return algum;
  };
  andar(raiz, '', 0);
  return linhas;
}

/** Project, track and step named by a router URL. The URL is percent-encoded, project ids are not. */
export function projectRoute(url: string): { id: string; stackId?: string; numero?: number } | null {
  const m = /^\/projeto\/([^/?#]+)(?:\/([^/?#]+)\/(\d+))?/.exec(url);
  if (!m) return null;
  return { id: decodeURIComponent(m[1]), stackId: m[2] && decodeURIComponent(m[2]), numero: m[3] ? Number(m[3]) : undefined };
}
