const RECUO = '    ';

/** Texto a inserir no Enter: quebra de linha + recuo da linha atual (+1 nível depois de { ( [ ou :). */
export function aoQuebrar(antesDoCursor: string): string {
  const linha = antesDoCursor.slice(antesDoCursor.lastIndexOf('\n') + 1);
  const base = linha.slice(0, linha.length - linha.trimStart().length);
  return '\n' + base + (/[{([:]$/.test(linha.trimEnd()) ? RECUO : '');
}

/** Ao digitar } ) ] numa linha só de espaços, quantos espaços apagar antes (um nível). */
export function aoFechar(antesDoCursor: string): number {
  const linha = antesDoCursor.slice(antesDoCursor.lastIndexOf('\n') + 1);
  return linha.length >= RECUO.length && linha.trim() === '' ? RECUO.length : 0;
}
