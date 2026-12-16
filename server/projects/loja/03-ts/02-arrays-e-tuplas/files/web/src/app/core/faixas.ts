export const FAIXAS_PRECO: [number, number][] = [
  [0, 100],
  [100, 500],
  [500, 5000]
];

export const CATEGORIAS: readonly string[] = ['Teclados', 'Mouses'];

export function maiorPreco(precos: number[]): number {
  return Math.max(...precos);
}

export function limitesDaFaixa(faixa: [number, number]): string {
  const [minimo, maximo] = faixa;
  return minimo + ' a ' + maximo;
}
