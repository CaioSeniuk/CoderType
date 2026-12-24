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

export interface Summary {
  certas: number; // equal lines from the top
  erro?: TypingError;
  faltam?: [de: number, ate: number];
}

/** Live check: the last line is still being typed, so a correct beginning is "missing", not wrong. */
export function resumo(digitado: string, alvo: string): Summary {
  const total = alvo.trimEnd().split('\n').length, atual = digitado.split('\n').length;
  const difs = comparar(digitado, alvo);
  if (!difs.length) return { certas: total };
  const falta = (d: TypingError) => d.digitou === undefined || (d.linha === atual && !!d.esperado?.startsWith(d.digitou));
  const certas = difs[0].linha - 1, erro = difs.find(d => !falta(d));
  return erro ? { certas, erro } : { certas, faltam: [difs[0].linha, total] };
}

/** [start, end) of the wrong text, from the first different character to the end of its line. */
export function wrongRange(digitado: string, erro?: TypingError): [number, number] {
  if (!erro) return [0, 0];
  const x = erro.digitou ?? '', y = erro.esperado ?? '';
  let c = 0;
  while (c < x.length && x[c] === y[c]) c++;
  const inicio = digitado.split('\n').slice(0, erro.linha - 1).reduce((n, l) => n + l.length + 1, 0);
  return [inicio + c, inicio + x.length];
}
