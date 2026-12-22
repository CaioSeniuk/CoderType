import { isAbsolute } from 'node:path';
import { parse } from 'yaml';
import { LessonError, MessageKey } from './messages';
import type { ZipEntry } from './project-files';

// What the rules need from wherever the lessons are stored. Paths are relative, '/'-separated; '' is the root.
export interface ProjectSource {
  dirs(path: string): string[];
  files(path: string): string[]; // every file below path, relative to it
  exists(path: string): boolean;
  read(path: string): string;
}

export const nomeDaPasta = (nome: string) =>
  nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function exigir(ok: unknown, onde: string, key: MessageKey, params?: Record<string, string | number>): asserts ok {
  if (!ok) throw new LessonError(onde, key, params);
}

const texto = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

// Lesson text: a plain string or { en, pt-BR } with at least one language filled.
export const localized = (v: any): boolean =>
  texto(v) || (!!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(k => k === 'en' || k === 'pt-BR')
    && (texto(v.en) || texto(v['pt-BR'])) && [v.en, v['pt-BR']].every(x => x === undefined || texto(x)));

// Identity of a step (progress key, duplicate check): the pt-BR title when present, so existing progress keeps its ✓.
export const titleKey = (t: any): string => (typeof t === 'string' ? t : t['pt-BR'] ?? t.en);

export const SUFIXO = '.txt';

// The learner types these files, so they cannot hold what the keyboard cannot produce. Only Makefiles keep tabs.
function typeable(path: string, code: string): string {
  const text = code.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  const spaced = /(^|\/)([Mm]akefile|GNUmakefile)$|\.mk$/.test(path) ? text : text.replaceAll('\t', '    ');
  // per line, not /[ \t]+$/gm: that regex is quadratic on long runs of spaces and froze the server on import
  return spaced.split('\n').map(line => line.trimEnd()).join('\n').replace(/\n$/, '');
}

/** Throws on the first invalid project; with `onInvalid`, reports it and loads the others. */
export function carregar(fonte: ProjectSource, onInvalid?: (folder: string, error: Error) => void) {
  const subpastas = (pasta: string) => fonte.dirs(pasta).filter(nome => !/^[_.]/.test(nome)).sort((a, b) => a.localeCompare(b));
  const lerYaml = (arquivo: string, onde: string): any => {
    exigir(fonte.exists(arquivo), onde, 'fileNotFound');
    try {
      return parse(fonte.read(arquivo));
    } catch (e) {
      throw new LessonError(onde, 'invalidYaml', { detail: (e as Error).message.split('\n')[0] });
    }
  };

  const ids = new Set<string>();
  const um = (dirProjeto: string) => {
    const base = dirProjeto;
    const p = lerYaml(`${base}/desafio.yml`, dirProjeto + '/desafio.yml');
    exigir(texto(p?.id) && localized(p?.name) && [p.resumo, p.description].every(v => v === undefined || localized(v)), dirProjeto, 'projectFields');
    exigir(!ids.has(p.id), dirProjeto, 'duplicateProjectId', { id: p.id });
    ids.add(p.id);

    const desafio = nomeDaPasta(typeof p.name === 'string' ? p.name : p.name['pt-BR'] ?? p.name.en);
    exigir(subpastas(base).includes(desafio), dirProjeto, 'missingChallengeFolder', { folder: desafio });
    exigir(desafio !== 'base', dirProjeto, 'reservedBase');
    const outra = subpastas(base).find(d => d !== desafio && d !== 'base');
    exigir(!outra, dirProjeto, 'strayFolder', { folder: outra ?? '', challenge: desafio });
    const baseStacks = `${base}/${desafio}`;
    const dirStacks = subpastas(baseStacks);
    exigir(dirStacks.length, dirProjeto + '/' + desafio, 'needsTrack');
    const stackIds = new Set<string>();
    const stacks = dirStacks.map(dirStack => {
      const onde = dirProjeto + '/' + desafio + '/' + dirStack;
      const stack = lerYaml(`${baseStacks}/${dirStack}/trilha.yml`, onde + '/trilha.yml');
      exigir(texto(stack?.id) && localized(stack?.name) && localized(stack?.area), onde, 'trackFields');
      exigir(!stackIds.has(stack.id), onde, 'duplicateTrackId', { id: stack.id });
      stackIds.add(stack.id);

      const dirEtapas = subpastas(`${baseStacks}/${dirStack}`);
      exigir(dirEtapas.length, onde, 'needsStep');
      const steps = dirEtapas.map(dirEtapa => {
        const ondeEtapa = onde + '/' + dirEtapa;
        const pastaEtapa = `${baseStacks}/${dirStack}/${dirEtapa}`;
        const e = lerYaml(`${pastaEtapa}/etapa.yml`, ondeEtapa + '/etapa.yml');
        exigir(localized(e?.title) && localized(e?.why) && localized(e?.explain) && localized(e?.checkpoint), ondeEtapa, 'stepFields');
        exigir(e.run === undefined || localized(e.run), ondeEtapa, 'runText');
        exigir(Array.isArray(e.syntax) && e.syntax.length >= 3, ondeEtapa, 'syntaxMin');
        exigir(e.syntax.every((x: any) => localized(x?.term) && localized(x?.text)), ondeEtapa, 'syntaxItem');
        exigir(Array.isArray(e.files) && e.files.length, ondeEtapa, 'needsFile');

        const files = e.files.map((caminho: unknown) => {
          exigir(typeof caminho === 'string' && caminho && !isAbsolute(caminho) && !caminho.split('/').includes('..'), ondeEtapa,
            'invalidFilePath', { path: JSON.stringify(caminho) });
          const arquivo = `${pastaEtapa}/files/${caminho + SUFIXO}`;
          exigir(fonte.exists(arquivo), ondeEtapa, 'missingFile', { file: caminho + SUFIXO });
          return { path: caminho, code: typeable(caminho as string, fonte.read(arquivo)) };
        });
        exigir(new Set(e.files).size === e.files.length, ondeEtapa, 'duplicateFiles');
        const solto = fonte.files(`${pastaEtapa}/files`).find(c => !c.endsWith(SUFIXO) || !e.files.includes(c.slice(0, -SUFIXO.length)));
        exigir(!solto, ondeEtapa, 'strayFile', { file: solto ?? '', suffix: SUFIXO });
        return { ...e, files };
      });
      exigir(new Set(steps.map(s => titleKey(s.title))).size === steps.length, onde, 'duplicateTitles');
      return { ...stack, steps };
    });
    const pastaBase = `${base}/base`;
    const arquivosBase = fonte.exists(pastaBase)
      ? fonte.files(pastaBase).map(c => {
          exigir(c.endsWith(SUFIXO), dirProjeto + '/base', 'baseSuffix', { file: c, suffix: SUFIXO });
          return { path: c.slice(0, -SUFIXO.length), code: fonte.read(`${pastaBase}/${c}`) };
        })
      : [];
    return Object.defineProperty({ ...p, stacks }, 'base', { value: arquivosBase });
  };
  return subpastas('').flatMap(pasta => {
    if (!onInvalid) return [um(pasta)];
    try {
      return [um(pasta)];
    } catch (e) {
      onInvalid(pasta, e as Error);
      return [];
    }
  });
}

// A ZIP made in Finder or Explorer has the project folder as its root.
export function semPastaRaiz(entradas: ZipEntry[]): ZipEntry[] {
  if (!entradas.some(e => e.path === 'desafio.yml') && entradas.length) {
    const raiz = entradas[0].path.split('/')[0] + '/';
    if (entradas.every(e => e.path.startsWith(raiz))) entradas = entradas.map(e => ({ ...e, path: e.path.slice(raiz.length) }));
  }
  exigir(entradas.some(e => e.path === 'desafio.yml'), 'zip', 'noDesafio');
  return entradas;
}

// An imported project needs a usable id that nothing else has.
export function exigirIdNovo(id: string, repetido: boolean): void {
  exigir(nomeDaPasta(id), id, 'idChars');
  exigir(!repetido, id, 'idExists');
}
