import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { criarZip, lerZip } from './download';
import { LessonError } from './domain/messages';
import { carregar as carregarDe, exigir, exigirIdNovo, nomeDaPasta, ProjectSource, semPastaRaiz } from './domain/project';
import { entradasDoYaml, ondeNoYaml } from './domain/yaml-import';

// Disk side of the lessons; the rules are in domain/.
export { nomeDaPasta };

export function listar(pasta: string, base = pasta): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap(d =>
    d.isDirectory() ? listar(join(pasta, d.name), base) : [relative(base, join(pasta, d.name)).split(sep).join('/')]);
}

export function naPasta(raiz: string): ProjectSource {
  return {
    dirs: path => readdirSync(join(raiz, path), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name),
    files: path => listar(join(raiz, path)),
    exists: path => existsSync(join(raiz, path)),
    read: path => readFileSync(join(raiz, path), 'utf8')
  };
}

export const carregar = (pasta: string, onInvalid?: (folder: string, error: Error) => void) =>
  carregarDe(naPasta(pasta), onInvalid);

const avisar = (pasta: string, erro: Error) => console.error(`Project "${pasta}" skipped: ${erro.message}`);

const PASTA = join(__dirname, '..', 'projects');
export const projects = carregar(PASTA, avisar);

export const templateZip = () =>
  criarZip(listar(join(PASTA, '_template')).map(path => ({ path, conteudo: readFileSync(join(PASTA, '_template', path), 'utf8') })));

// Valida o zip numa pasta temporária (mesmas regras do carregar) e só então move para projects/<id>.
export function importar(arquivo: Buffer, pasta = PASTA, lista: any[] = projects) {
  // zip começa com "PK"; qualquer outra coisa é tratada como o projeto num YAML só
  const ehZip = arquivo.subarray(0, 2).toString() === 'PK';
  let entradas = ehZip ? lerZip(arquivo) : entradasDoYaml(arquivo.toString('utf8')); // lerZip já tira o lixo do Finder
  entradas = semPastaRaiz(entradas);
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
    exigirIdNovo(p.id, lista.some(x => x.id === p.id) || existsSync(dir));
    renameSync(join(tmp, 'zip'), dir);
    lista.push(p);
    return p;
  } catch (e) {
    // YAML: troca a pasta gerada (zip/<desafio>/001/002) pela posição no arquivo (yaml/trilhas[0].etapas[1])
    if (!ehZip && e instanceof LessonError) e.relocate(ondeNoYaml(e.where));
    throw e;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
