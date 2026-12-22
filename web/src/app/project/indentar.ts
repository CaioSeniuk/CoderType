const RECUO = '    ';

/** Texto a inserir no Enter: quebra de linha + recuo da linha atual (+1 nível depois de { ( [ ou :). */
export function aoQuebrar(antesDoCursor: string, recuo = RECUO): string {
  const linha = antesDoCursor.slice(antesDoCursor.lastIndexOf('\n') + 1);
  const base = linha.slice(0, linha.length - linha.trimStart().length);
  return '\n' + base + (/[{([:]$/.test(linha.trimEnd()) ? recuo : '');
}

/** Ao digitar } ) ] numa linha só de espaços, quantos espaços apagar antes (um nível). */
export function aoFechar(antesDoCursor: string): number {
  const linha = antesDoCursor.slice(antesDoCursor.lastIndexOf('\n') + 1);
  return linha.length >= RECUO.length && linha.trim() === '' ? RECUO.length : 0;
}

/** Characters to drop before Enter: all of a whitespace-only line, so blank lines stay empty like the target's. */
export function blankLineLength(beforeCursor: string): number {
  const line = beforeCursor.slice(beforeCursor.lastIndexOf('\n') + 1);
  return line.trim() === '' ? line.length : 0;
}
