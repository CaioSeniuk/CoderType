import type { MessageKey } from '../core/i18n';

export interface TypingError {
  linha: number;
  esperado?: string;
  digitou?: string;
  dica: MessageKey;
  params?: Record<string, number>;
}

const recuo = (s: string) => s.length - s.trimStart().length;

// Returns an i18n key (and params) so the hint follows the chosen language.
function dica(x: string | undefined, y: string | undefined): Pick<TypingError, 'dica' | 'params'> {
  if (x === undefined) return { dica: 'diff.missingLine' };
  if (y === undefined) return { dica: 'diff.extraLine' };
  if (x.replace(/\s/g, '') === y.replace(/\s/g, '')) {
    return recuo(x) !== recuo(y) ? { dica: 'diff.indent', params: { want: recuo(y), have: recuo(x) } } : { dica: 'diff.spaces' };
  }
  if (x.toLowerCase() === y.toLowerCase()) return { dica: 'diff.case' };
  if (y.startsWith(x)) return { dica: 'diff.incomplete' };
  if (x.startsWith(y)) return { dica: 'diff.extraEnd' };
  let c = 0;
  while (x[c] === y[c]) c++;
  return { dica: 'diff.column', params: { col: c + 1 } };
}

export function comparar(digitado: string, alvo: string): TypingError[] {
  const a = digitado.trimEnd().split('\n'), b = alvo.trimEnd().split('\n');
  const erros: TypingError[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = i < a.length && digitado.trim() !== '' ? a[i] : undefined;
    const y = b[i];
    if (x !== y) erros.push({ linha: i + 1, esperado: y, digitou: x, ...dica(x, y) });
  }
  return erros;
}
