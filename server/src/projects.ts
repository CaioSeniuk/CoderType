import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { parse, stringify } from 'yaml';
import { criarZip, ZipEntry, lerZip } from './download';
import { LessonError, MessageKey } from './messages';

export const nomeDaPasta = (nome: string) =>
  nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function exigir(ok: unknown, onde: string, key: MessageKey, params?: Record<string, string | number>): asserts ok {
  if (!ok) throw new LessonError(onde, key, params);
}

const subpastas = (pasta: string) =>
  readdirSync(pasta, { withFileTypes: true })
    .filter(d => d.isDirectory() && !/^[_.]/.test(d.name))
    .map(d => d.name)
    .sort();

function lerYaml(arquivo: string, onde: string): any {
  exigir(existsSync(arquivo), onde, 'fileNotFound');
  try {
    return parse(readFileSync(arquivo, 'utf8'));
  } catch (e) {
    throw new LessonError(onde, 'invalidYaml', { detail: (e as Error).message.split('\n')[0] });
  }
}

const texto = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

// Lesson text: a plain string or { en, pt-BR } with at least one language filled.
const localized = (v: any): boolean =>
  texto(v) || (!!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(k => k === 'en' || k === 'pt-BR')
    && (texto(v.en) || texto(v['pt-BR'])) && [v.en, v['pt-BR']].every(x => x === undefined || texto(x)));

// Identity of a step (progress key, duplicate check): the pt-BR title when present, so existing progress keeps its ✓.
export const titleKey = (t: any): string => (typeof t === 'string' ? t : t['pt-BR'] ?? t.en);

const SUFIXO = '.txt';

export function listar(pasta: string, base = pasta): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap(d =>
    d.isDirectory() ? listar(join(pasta, d.name), base) : [relative(base, join(pasta, d.name)).split(sep).join('/')]);
}

export function carregar(pasta: string) {
  const ids = new Set<string>();
  return subpastas(pasta).map(dirProjeto => {
    const base = join(pasta, dirProjeto);
    const p = lerYaml(join(base, 'desafio.yml'), dirProjeto + '/desafio.yml');
    exigir(texto(p?.id) && localized(p?.name) && [p.resumo, p.description].every(v => v === undefined || localized(v)), dirProjeto, 'projectFields');
    exigir(!ids.has(p.id), dirProjeto, 'duplicateProjectId', { id: p.id });
    ids.add(p.id);

    const desafio = nomeDaPasta(typeof p.name === 'string' ? p.name : p.name['pt-BR'] ?? p.name.en);
    exigir(subpastas(base).includes(desafio), dirProjeto, 'missingChallengeFolder', { folder: desafio });
    exigir(desafio !== 'base', dirProjeto, 'reservedBase');
    const outra = subpastas(base).find(d => d !== desafio && d !== 'base');
    exigir(!outra, dirProjeto, 'strayFolder', { folder: outra ?? '', challenge: desafio });
    const baseStacks = join(base, desafio);
    const dirStacks = subpastas(baseStacks);
    exigir(dirStacks.length, dirProjeto + '/' + desafio, 'needsTrack');
    const stackIds = new Set<string>();
    const stacks = dirStacks.map(dirStack => {
      const onde = dirProjeto + '/' + desafio + '/' + dirStack;
      const stack = lerYaml(join(baseStacks, dirStack, 'trilha.yml'), onde + '/trilha.yml');
      exigir(texto(stack?.id) && localized(stack?.name) && localized(stack?.area), onde, 'trackFields');
      exigir(!stackIds.has(stack.id), onde, 'duplicateTrackId', { id: stack.id });
      stackIds.add(stack.id);

      const dirEtapas = subpastas(join(baseStacks, dirStack));
      exigir(dirEtapas.length, onde, 'needsStep');
      const steps = dirEtapas.map(dirEtapa => {
        const ondeEtapa = onde + '/' + dirEtapa;
        const pastaEtapa = join(baseStacks, dirStack, dirEtapa);
        const e = lerYaml(join(pastaEtapa, 'etapa.yml'), ondeEtapa + '/etapa.yml');
        exigir(localized(e?.title) && localized(e?.why) && localized(e?.explain) && localized(e?.checkpoint), ondeEtapa, 'stepFields');
        exigir(e.run === undefined || localized(e.run), ondeEtapa, 'runText');
        exigir(Array.isArray(e.syntax) && e.syntax.length >= 3, ondeEtapa, 'syntaxMin');
        exigir(e.syntax.every((x: any) => localized(x?.term) && localized(x?.text)), ondeEtapa, 'syntaxItem');
        exigir(Array.isArray(e.files) && e.files.length, ondeEtapa, 'needsFile');

        const files = e.files.map((caminho: unknown) => {
          exigir(typeof caminho === 'string' && caminho && !isAbsolute(caminho) && !caminho.split('/').includes('..'), ondeEtapa,
            'invalidFilePath', { path: JSON.stringify(caminho) });
          const arquivo = join(pastaEtapa, 'files', caminho + SUFIXO);
          exigir(existsSync(arquivo), ondeEtapa, 'missingFile', { file: caminho + SUFIXO });
          return { path: caminho, code: readFileSync(arquivo, 'utf8').replaceAll('\r\n', '\n').replace(/\n$/, '') };
        });
        exigir(new Set(e.files).size === e.files.length, ondeEtapa, 'duplicateFiles');
        const solto = listar(join(pastaEtapa, 'files')).find(c => !c.endsWith(SUFIXO) || !e.files.includes(c.slice(0, -SUFIXO.length)));
        exigir(!solto, ondeEtapa, 'strayFile', { file: solto ?? '', suffix: SUFIXO });
        return { ...e, files };
      });
      exigir(new Set(steps.map(s => titleKey(s.title))).size === steps.length, onde, 'duplicateTitles');
      return { ...stack, steps };
    });
    const pastaBase = join(base, 'base');
    const arquivosBase = existsSync(pastaBase)
      ? listar(pastaBase).map(c => {
          exigir(c.endsWith(SUFIXO), dirProjeto + '/base', 'baseSuffix', { file: c, suffix: SUFIXO });
          return { path: c.slice(0, -SUFIXO.length), code: readFileSync(join(pastaBase, c), 'utf8') };
        })
      : [];
    return Object.defineProperty({ ...p, stacks }, 'base', { value: arquivosBase });
  });
}

const PASTA = join(__dirname, '..', 'projects');
export const projects = carregar(PASTA);

export const templateZip = () =>
  criarZip(listar(join(PASTA, '_template')).map(path => ({ path, conteudo: readFileSync(join(PASTA, '_template', path), 'utf8') })));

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

// Valida o zip numa pasta temporária (mesmas regras do carregar) e só então move para projects/<id>.
export function importar(arquivo: Buffer, pasta = PASTA, lista: any[] = projects) {
  // zip começa com "PK"; qualquer outra coisa é tratada como o projeto num YAML só
  const ehZip = arquivo.subarray(0, 2).toString() === 'PK';
  let entradas = ehZip ? lerZip(arquivo) : entradasDoYaml(arquivo.toString('utf8')); // lerZip já tira o lixo do Finder
  // zip feito no Finder/Explorer traz a pasta do projeto como raiz
  if (!entradas.some(e => e.path === 'desafio.yml') && entradas.length) {
    const raiz = entradas[0].path.split('/')[0] + '/';
    if (entradas.every(e => e.path.startsWith(raiz))) entradas = entradas.map(e => ({ ...e, path: e.path.slice(raiz.length) }));
  }
  exigir(entradas.some(e => e.path === 'desafio.yml'), 'zip', 'noDesafio');
  const tmp = mkdtempSync(join(pasta, '.importando-'));
  try {
    for (const e of entradas) {
      const destino = join(tmp, 'zip', e.path);
      mkdirSync(dirname(destino), { recursive: true });
      writeFileSync(destino, e.conteudo);
    }
    const [p] = carregar(tmp);
    exigir(p, 'zip', 'noProject');
    const dir = join(pasta, nomeDaPasta(p.id));
    exigir(nomeDaPasta(p.id), p.id, 'idChars');
    exigir(!lista.some(x => x.id === p.id) && !existsSync(dir), p.id, 'idExists');
    renameSync(join(tmp, 'zip'), dir);
    lista.push(p);
    return p;
  } catch (e) {
    // YAML: troca a pasta gerada (zip/<desafio>/001/002) pela posição no arquivo (yaml/trilhas[0].etapas[1])
    if (!ehZip && e instanceof LessonError) e.relocate(e.where.replace(/^zip\/[^/]+\/(\d{3})(?:\/(\d{3}))?/,
      (_, t, s) => 'yaml/trilhas[' + (t - 1) + ']' + (s ? '.etapas[' + (s - 1) + ']' : '')));
    throw e;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
