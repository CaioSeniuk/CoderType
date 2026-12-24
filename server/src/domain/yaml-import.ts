import { parse, stringify } from 'yaml';
import { LessonError } from './messages';
import { exigir, localized, nomeDaPasta, SUFIXO, titleKey } from './project';
import { caminhoSeguro, MAX_ENTRADAS, MAX_TOTAL, type ZipEntry } from './project-files';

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
  let quantas = 0, total = 0;
  const entrada = (path: string, conteudo: string): ZipEntry => {
    exigir(++quantas <= MAX_ENTRADAS, 'yaml', 'tooManyFiles', { max: MAX_ENTRADAS });
    exigir((total += conteudo.length) <= MAX_TOTAL, 'yaml', 'tooBigUnzipped', { mb: MAX_TOTAL / 1_000_000 });
    return { path, conteudo };
  };
  const arquivos = (mapa: unknown, pasta: string, onde: string): ZipEntry[] => {
    exigir(mapa === undefined || (mapa && typeof mapa === 'object' && !Array.isArray(mapa)), onde, 'yamlMap');
    return Object.entries(mapa ?? {}).map(([caminho, codigo]) => {
      exigir(typeof codigo === 'string', onde, 'yamlFileText', { path: caminho });
      exigir(caminhoSeguro(caminho), onde, 'yamlPath', { path: caminho });
      return entrada(pasta + caminho + SUFIXO, codigo);
    });
  };
  const { trilhas, base, ...desafio } = y;
  const raiz = nomeDaPasta(titleKey(y.name)) + '/';
  return [
    entrada('desafio.yml', stringify(desafio)),
    ...arquivos(base, 'base/', 'yaml/base'),
    ...trilhas.flatMap((t: any, i: number) => {
      const onde = 'yaml/trilhas[' + i + ']';
      exigir(Array.isArray(t?.etapas), onde, 'yamlSteps');
      const { etapas, ...trilha } = t;
      const pt = raiz + n(i) + '/';
      return [
        entrada(pt + 'trilha.yml', stringify(trilha)),
        ...etapas.flatMap((e: any, j: number) => {
          const ondeEtapa = onde + '.etapas[' + j + ']';
          const pe = pt + n(j) + '/';
          const files = arquivos(e?.files, pe + 'files/', ondeEtapa);
          return [entrada(pe + 'etapa.yml', stringify({ ...e, files: Object.keys(e?.files ?? {}) })), ...files];
        })
      ];
    })
  ];
}

// YAML: swaps the generated folder (zip/<challenge>/001/002) for the position in the file (yaml/trilhas[0].etapas[1]).
export const ondeNoYaml = (onde: string) => onde.replace(/^zip\/[^/]+\/(\d{3})(?:\/(\d{3}))?/,
  (_, t, s) => 'yaml/trilhas[' + (t - 1) + ']' + (s ? '.etapas[' + (s - 1) + ']' : ''));
