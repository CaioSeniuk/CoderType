import type { Projeto } from './modelos';

export interface Linha {
  caminho: string;
  nome: string;
  nivel: number;
  dir: boolean;
  temAtual: boolean; // pasta com algum arquivo da etapa aberta (abre sozinha)
  estado?: 'atual' | 'feito' | 'futuro';
  link?: (string | number)[]; // etapa em que o arquivo é digitado
}

// Caminho de arquivo de verdade (api/Services/X.cs); ignora textos como "Terminal (na pasta loja/)"
const ehArquivo = (c: string) => /^[\w.-]+(\/[\w.-]+)+$/.test(c);

// Árvore de pastas do projeto, montada só com os caminhos das lições.
// Cada arquivo aponta para a etapa em que é digitado: a mais recente até aqui, ou a primeira se ainda não chegou.
export function montarArquivos(p: Projeto, stackId: string, etapa: number): Linha[] {
  // Ordem do curso: a etapa N de todas as stacks vem antes da N+1
  const pos = (e: number, t: number) => e * p.stacks.length + t;
  const atual = pos(etapa - 1, p.stacks.findIndex(s => s.id === stackId));
  const donos = new Map<string, { pos: number; link: (string | number)[] }[]>();
  p.stacks.forEach((st, t) => st.steps.forEach((e, i) => e.files.forEach(f => {
    if (!ehArquivo(f.path)) return;
    if (!donos.has(f.path)) donos.set(f.path, []);
    donos.get(f.path)!.push({ pos: pos(i, t), link: ['/projeto', p.id, st.id, i + 1] });
  })));

  interface No { filhos: Map<string, No>; arquivo?: Pick<Linha, 'estado' | 'link'> }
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
    no.arquivo = { link: dono.link, estado: !ate.length ? 'futuro' : dono.pos === atual ? 'atual' : 'feito' };
  }

  const linhas: Linha[] = [];
  const andar = (no: No, caminho: string, nivel: number): boolean => {
    // pastas primeiro, depois arquivos, cada grupo em ordem alfabética (como numa IDE)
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
