import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { parse, stringify } from 'yaml';
import { criarZip, ZipEntry, lerZip } from './download';

export const nomeDaPasta = (nome: string) =>
  nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function exigir(ok: unknown, onde: string, regra: string): asserts ok {
  if (!ok) throw new Error(onde + ': ' + regra);
}

const subpastas = (pasta: string) =>
  readdirSync(pasta, { withFileTypes: true })
    .filter(d => d.isDirectory() && !/^[_.]/.test(d.name))
    .map(d => d.name)
    .sort();

function lerYaml(arquivo: string, onde: string): any {
  exigir(existsSync(arquivo), onde, 'arquivo não encontrado');
  try {
    return parse(readFileSync(arquivo, 'utf8'));
  } catch (e) {
    throw new Error(onde + ': YAML inválido (' + (e as Error).message.split('\n')[0] + ')');
  }
}

const texto = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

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
    exigir(texto(p?.id) && texto(p?.name), dirProjeto, 'desafio.yml precisa de id e name (texto)');
    exigir(!ids.has(p.id), dirProjeto, 'o id "' + p.id + '" já é usado por outro projeto');
    ids.add(p.id);

    const desafio = nomeDaPasta(p.name);
    exigir(subpastas(base).includes(desafio), dirProjeto, 'falta a pasta do desafio "' + desafio + '" (nome do projeto) com as trilhas dentro');
    exigir(desafio !== 'base', dirProjeto, 'o nome do projeto não pode virar a pasta "base", reservada para os arquivos-base');
    const outra = subpastas(base).find(d => d !== desafio && d !== 'base');
    exigir(!outra, dirProjeto, 'a pasta "' + outra + '" está fora da pasta do desafio "' + desafio + '"; coloque as trilhas dentro dela');
    const baseStacks = join(base, desafio);
    const dirStacks = subpastas(baseStacks);
    exigir(dirStacks.length, dirProjeto + '/' + desafio, 'o desafio precisa de ao menos uma trilha (pasta com trilha.yml)');
    const stackIds = new Set<string>();
    const stacks = dirStacks.map(dirStack => {
      const onde = dirProjeto + '/' + desafio + '/' + dirStack;
      const stack = lerYaml(join(baseStacks, dirStack, 'trilha.yml'), onde + '/trilha.yml');
      exigir(texto(stack?.id) && texto(stack?.name) && texto(stack?.area), onde, 'trilha.yml precisa de id, name e area (texto)');
      exigir(!stackIds.has(stack.id), onde, 'o id de trilha "' + stack.id + '" está repetido');
      stackIds.add(stack.id);

      const dirEtapas = subpastas(join(baseStacks, dirStack));
      exigir(dirEtapas.length, onde, 'cada trilha precisa de ao menos 1 etapa');
      const steps = dirEtapas.map(dirEtapa => {
        const ondeEtapa = onde + '/' + dirEtapa;
        const pastaEtapa = join(baseStacks, dirStack, dirEtapa);
        const e = lerYaml(join(pastaEtapa, 'etapa.yml'), ondeEtapa + '/etapa.yml');
        exigir(texto(e?.title) && texto(e?.why) && texto(e?.explain) && texto(e?.checkpoint), ondeEtapa, 'a etapa precisa de title, why, explain e checkpoint (texto)');
        exigir(e.run === undefined || texto(e.run), ondeEtapa, 'run, se existir, é texto');
        exigir(Array.isArray(e.syntax) && e.syntax.length >= 3, ondeEtapa, 'a etapa precisa de ao menos 3 itens em syntax');
        exigir(e.syntax.every((x: any) => texto(x?.term) && texto(x?.text)), ondeEtapa, 'cada item de syntax precisa de term e text (texto; use aspas se começar com { [ * & ! | > % @ ou for true/null/número)');
        exigir(Array.isArray(e.files) && e.files.length, ondeEtapa, 'a etapa precisa de ao menos 1 arquivo em files');

        const files = e.files.map((caminho: unknown) => {
          exigir(typeof caminho === 'string' && caminho && !isAbsolute(caminho) && !caminho.split('/').includes('..'), ondeEtapa,
            'caminho de arquivo inválido: ' + JSON.stringify(caminho));
          const arquivo = join(pastaEtapa, 'files', caminho + SUFIXO);
          exigir(existsSync(arquivo), ondeEtapa, 'falta o arquivo files/' + caminho + SUFIXO);
          return { path: caminho, code: readFileSync(arquivo, 'utf8').replaceAll('\r\n', '\n').replace(/\n$/, '') };
        });
        exigir(new Set(e.files).size === e.files.length, ondeEtapa, 'há arquivos repetidos em files');
        const solto = listar(join(pastaEtapa, 'files')).find(c => !c.endsWith(SUFIXO) || !e.files.includes(c.slice(0, -SUFIXO.length)));
        exigir(!solto, ondeEtapa, 'files/' + solto + ' não está na lista "files" do etapa.yml (ou falta o "' + SUFIXO + '" no fim do nome)');
        return { ...e, files };
      });
      exigir(new Set(steps.map(s => s.title)).size === steps.length, onde, 'há títulos de etapa repetidos');
      return { ...stack, steps };
    });
    const pastaBase = join(base, 'base');
    const arquivosBase = existsSync(pastaBase)
      ? listar(pastaBase).map(c => {
          exigir(c.endsWith(SUFIXO), dirProjeto + '/base', 'base/' + c + ' precisa terminar com "' + SUFIXO + '"');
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
    throw new Error('yaml: YAML inválido (' + (e as Error).message.split('\n')[0] + ')');
  }
  exigir(y && typeof y === 'object' && texto(y.name), 'yaml', 'precisa de id, name e trilhas');
  exigir(Array.isArray(y.trilhas) && y.trilhas.length, 'yaml', 'trilhas precisa ser uma lista com ao menos uma trilha');
  const n = (i: number) => String(i + 1).padStart(3, '0'); // as pastas são ordenadas pelo nome
  const arquivos = (mapa: unknown, pasta: string, onde: string): ZipEntry[] => {
    exigir(mapa === undefined || (mapa && typeof mapa === 'object' && !Array.isArray(mapa)), onde, 'use caminho: conteúdo (um mapa)');
    return Object.entries(mapa ?? {}).map(([caminho, codigo]) => {
      exigir(typeof codigo === 'string', onde, 'o conteúdo de ' + caminho + ' precisa ser texto (use |)');
      exigir(!caminho.startsWith('/') && !caminho.includes('\\') && !caminho.split('/').includes('..'), onde, 'caminho inválido "' + caminho + '"');
      return { path: pasta + caminho + SUFIXO, conteudo: codigo };
    });
  };
  const { trilhas, base, ...desafio } = y;
  const raiz = nomeDaPasta(y.name) + '/';
  return [
    { path: 'desafio.yml', conteudo: stringify(desafio) },
    ...arquivos(base, 'base/', 'yaml/base'),
    ...trilhas.flatMap((t: any, i: number) => {
      const onde = 'yaml/trilhas[' + i + ']';
      exigir(Array.isArray(t?.etapas), onde, 'etapas precisa ser uma lista');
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
  exigir(entradas.some(e => e.path === 'desafio.yml'), 'zip', 'não tem desafio.yml na raiz (zip da pasta do desafio, não de uma pasta acima nem do download do projeto)');
  const tmp = mkdtempSync(join(pasta, '.importando-'));
  try {
    for (const e of entradas) {
      const destino = join(tmp, 'zip', e.path);
      mkdirSync(dirname(destino), { recursive: true });
      writeFileSync(destino, e.conteudo);
    }
    const [p] = carregar(tmp);
    exigir(p, 'zip', 'não tem a pasta do projeto (desafio.yml na raiz)');
    const dir = join(pasta, nomeDaPasta(p.id));
    exigir(nomeDaPasta(p.id), p.id, 'o id precisa ter letras ou números');
    exigir(!lista.some(x => x.id === p.id) && !existsSync(dir), p.id, 'já existe um projeto com esse id');
    renameSync(join(tmp, 'zip'), dir);
    lista.push(p);
    return p;
  } catch (e) {
    // YAML: troca a pasta gerada (zip/<desafio>/001/002) pela posição no arquivo (yaml/trilhas[0].etapas[1])
    if (!ehZip && e instanceof Error) e.message = e.message.replace(/^zip\/[^/]+\/(\d{3})(?:\/(\d{3}))?/,
      (_, t, s) => 'yaml/trilhas[' + (t - 1) + ']' + (s ? '.etapas[' + (s - 1) + ']' : ''));
    throw e;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
