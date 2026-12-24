export type Lang = 'en' | 'pt-BR';
type Params = Record<string, string | number>;

const messages = {
  fileNotFound: ['file not found', 'arquivo não encontrado'],
  invalidYaml: ['invalid YAML ({detail})', 'YAML inválido ({detail})'],
  projectFields: ['desafio.yml needs id and name (text)', 'desafio.yml precisa de id e name (texto)'],
  duplicateProjectId: ['the id "{id}" is already used by another project', 'o id "{id}" já é usado por outro projeto'],
  missingChallengeFolder: ['missing the challenge folder "{folder}" (project name) with the tracks inside', 'falta a pasta do desafio "{folder}" (nome do projeto) com as trilhas dentro'],
  reservedBase: ['the project name cannot become the folder "base", reserved for base files', 'o nome do projeto não pode virar a pasta "base", reservada para os arquivos-base'],
  strayFolder: ['the folder "{folder}" is outside the challenge folder "{challenge}"; put the tracks inside it', 'a pasta "{folder}" está fora da pasta do desafio "{challenge}"; coloque as trilhas dentro dela'],
  needsTrack: ['the challenge needs at least one track (folder with trilha.yml)', 'o desafio precisa de ao menos uma trilha (pasta com trilha.yml)'],
  trackFields: ['trilha.yml needs id, name and area (text)', 'trilha.yml precisa de id, name e area (texto)'],
  duplicateTrackId: ['the track id "{id}" is repeated', 'o id de trilha "{id}" está repetido'],
  needsStep: ['each track needs at least 1 step', 'cada trilha precisa de ao menos 1 etapa'],
  stepFields: ['the step needs title, why, explain and checkpoint (text)', 'a etapa precisa de title, why, explain e checkpoint (texto)'],
  runText: ['run, if present, is text', 'run, se existir, é texto'],
  syntaxMin: ['the step needs at least 3 items in syntax', 'a etapa precisa de ao menos 3 itens em syntax'],
  syntaxItem: ['each syntax item needs term and text (text; quote it if it starts with { [ * & ! | > % @ or is true/null/a number)', 'cada item de syntax precisa de term e text (texto; use aspas se começar com { [ * & ! | > % @ ou for true/null/número)'],
  needsFile: ['the step needs at least 1 file in files', 'a etapa precisa de ao menos 1 arquivo em files'],
  invalidFilePath: ['invalid file path: {path}', 'caminho de arquivo inválido: {path}'],
  missingFile: ['missing the file files/{file}', 'falta o arquivo files/{file}'],
  duplicateFiles: ['there are repeated files in files', 'há arquivos repetidos em files'],
  strayFile: ['files/{file} is not in the "files" list of etapa.yml (or the "{suffix}" at the end of the name is missing)', 'files/{file} não está na lista "files" do etapa.yml (ou falta o "{suffix}" no fim do nome)'],
  duplicateTitles: ['there are repeated step titles', 'há títulos de etapa repetidos'],
  baseSuffix: ['base/{file} must end with "{suffix}"', 'base/{file} precisa terminar com "{suffix}"'],
  yamlFields: ['needs id, name and trilhas', 'precisa de id, name e trilhas'],
  yamlTracks: ['trilhas must be a list with at least one track', 'trilhas precisa ser uma lista com ao menos uma trilha'],
  yamlMap: ['use path: content (a map)', 'use caminho: conteúdo (um mapa)'],
  yamlFileText: ['the content of {path} must be text (use |)', 'o conteúdo de {path} precisa ser texto (use |)'],
  yamlPath: ['invalid path "{path}"', 'caminho inválido "{path}"'],
  yamlSteps: ['etapas must be a list', 'etapas precisa ser uma lista'],
  noDesafio: ['no desafio.yml at the root (zip the challenge folder, not a folder above it nor the project download)', 'não tem desafio.yml na raiz (zip da pasta do desafio, não de uma pasta acima nem do download do projeto)'],
  noProject: ['no project folder (desafio.yml at the root)', 'não tem a pasta do projeto (desafio.yml na raiz)'],
  idChars: ['the id needs letters or numbers', 'o id precisa ter letras ou números'],
  idExists: ['a project with this id already exists', 'já existe um projeto com esse id'],
  zipPath: ['invalid path "{path}"', 'caminho inválido "{path}"'],
  notZip: ['the file is not a valid .zip', 'o arquivo não é um .zip válido'],
  tooManyFiles: ['too many files (max {max})', 'arquivos demais (máximo {max})'],
  corruptDirectory: ['corrupted directory', 'diretório corrompido'],
  tooBigUnzipped: ['the project is over {mb} MB once opened', 'o projeto passa de {mb} MB depois de aberto'],
  corrupt: ['corrupted or too large file', 'arquivo corrompido ou grande demais'],
  tooBig: ['the file is over {mb} MB', 'o arquivo passa de {mb} MB']
} satisfies Record<string, [en: string, ptBR: string]>;

export type MessageKey = keyof typeof messages;

export function format(lang: Lang, key: MessageKey, params: Params = {}): string {
  const text = messages[key][lang === 'pt-BR' ? 1 : 0];
  return text.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ''));
}

// A validation error that can be shown in any language; `message` is English (logs and tests).
export class LessonError extends Error {
  constructor(public where: string, readonly key: MessageKey, readonly params: Params = {}) {
    super();
    this.relocate(where);
  }

  relocate(where: string): void {
    this.where = where;
    this.message = this.in('en');
  }

  in(lang: Lang): string {
    return (this.where ? this.where + ': ' : '') + format(lang, this.key, this.params);
  }
}

export const langFrom = (acceptLanguage: string | undefined): Lang => (/^pt\b/i.test(acceptLanguage ?? '') ? 'pt-BR' : 'en');
