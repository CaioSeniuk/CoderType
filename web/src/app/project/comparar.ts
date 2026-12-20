export interface TypingError {
  linha: number;
  esperado?: string;
  digitou?: string;
  dica: string;
}

const recuo = (s: string) => s.length - s.trimStart().length;

function dica(x: string | undefined, y: string | undefined): string {
  if (x === undefined) return 'Falta escrever esta linha.';
  if (y === undefined) return 'Esta linha não existe no código; apague-a.';
  if (x.replace(/\s/g, '') === y.replace(/\s/g, '')) {
    return recuo(x) !== recuo(y)
      ? `O texto está certo, mas a indentação não: esperado ${recuo(y)} espaços no começo, você tem ${recuo(x)}.`
      : 'O texto está certo, mas há espaços a mais ou a menos dentro ou no fim da linha.';
  }
  if (x.toLowerCase() === y.toLowerCase()) return 'Maiúsculas e minúsculas diferentes.';
  if (y.startsWith(x)) return 'A linha está incompleta.';
  if (x.startsWith(y)) return 'Há texto a mais no fim da linha.';
  let c = 0;
  while (x[c] === y[c]) c++;
  return `Diferente a partir da coluna ${c + 1}: esperado "${y[c]}", você digitou "${x[c]}".`;
}

export function comparar(digitado: string, alvo: string): TypingError[] {
  const a = digitado.trimEnd().split('\n'), b = alvo.trimEnd().split('\n');
  const erros: TypingError[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = i < a.length && digitado.trim() !== '' ? a[i] : undefined;
    const y = b[i];
    if (x !== y) erros.push({ linha: i + 1, esperado: y, digitou: x, dica: dica(x, y) });
  }
  return erros;
}
