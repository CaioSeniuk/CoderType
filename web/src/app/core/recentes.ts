/** Stores the value under the last key, so the order of the keys tells which project was opened last.
    shortcut: JS lists integer-like keys first ("2024"), store dates if such project ids become common. */
export function lembrarPorUltimo(m: Record<string, string>, id: string, valor: string): Record<string, string> {
  const { [id]: _, ...resto } = m;
  return { ...resto, [id]: valor };
}

/** Project ids, last opened first. */
export const recentes = (m: Record<string, string>): string[] => Object.keys(m).reverse();
