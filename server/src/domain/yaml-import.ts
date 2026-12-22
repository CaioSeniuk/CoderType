import { parse, stringify } from 'yaml';
import { LessonError } from './messages';
import { exigir, localized, nomeDaPasta, SUFIXO } from './project';
import type { ZipEntry } from './project-files';

// Projeto num YAML só: vira as mesmas entradas que o zip teria, e o importar valida igual.
export function entradasDoYaml(conteudo: string): ZipEntry[] {
  let y: any;
  try {
    y = parse(conteudo);
  } catch (e) {
    throw new LessonError('yaml', 'invalidYaml', { detail: (e as Error).message.split('\n')[0] });
  }
  exigir(y && typeof y === 'object' && localized(y.name), 'yaml', 'yamlFields');
  exigir(Array.isArray(y.trilhas) && y.trilhas.length, 'yaml', 'yamlTracks');
  const n = (i: number) => String(i + 1).padStart(3, '0'); // as pastas são ordenadas pelo nome
  const arquivos = (mapa: unknown, pasta: string, onde: string): ZipEntry[] => {
    exigir(mapa === undefined || (mapa && typeof mapa === 'object' && !Array.isArray(mapa)), onde, 'yamlMap');
    return Object.entries(mapa ?? {}).map(([caminho, codigo]) => {
      exigir(typeof codigo === 'string', onde, 'yamlFileText', { path: caminho });
      exigir(!caminho.startsWith('/') && !caminho.includes('\\') && !caminho.split('/').includes('..'), onde, 'yamlPath', { path: caminho });
      return { path: pasta + caminho + SUFIXO, conteudo: codigo };
    });
  };
  const { trilhas, base, ...desafio } = y;
  const raiz = nomeDaPasta(typeof y.name === 'string' ? y.name : y.name['pt-BR'] ?? y.name.en) + '/';
  return [
    { path: 'desafio.yml', conteudo: stringify(desafio) },
    ...arquivos(base, 'base/', 'yaml/base'),
    ...trilhas.flatMap((t: any, i: number) => {
      const onde = 'yaml/trilhas[' + i + ']';
      exigir(Array.isArray(t?.etapas), onde, 'yamlSteps');
      const { etapas, ...trilha } = t;
      const pt = raiz + n(i) + '/';
      return [
        { path: pt + 'trilha.yml', conteudo: stringify(trilha) },
        ...etapas.flatMap((e: any, j: number) => {
          const ondeEtapa = onde + '.etapas[' + j + ']';
          const pe = pt + n(j) + '/';
          const files = arquivos(e?.files, pe + 'files/', ondeEtapa);
          return [{ path: pe + 'etapa.yml', conteudo: stringify({ ...e, files: Object.keys(e?.files ?? {}) }) }, ...files];
        })
      ];
    })
  ];
}

// YAML: swaps the generated folder (zip/<challenge>/001/002) for the position in the file (yaml/trilhas[0].etapas[1]).
export const ondeNoYaml = (onde: string) => onde.replace(/^zip\/[^/]+\/(\d{3})(?:\/(\d{3}))?/,
  (_, t, s) => 'yaml/trilhas[' + (t - 1) + ']' + (s ? '.etapas[' + (s - 1) + ']' : ''));
