import { Produto } from './produto';
import { Situacao } from './situacao';

export function formatarPreco(valor: number, moeda = 'BRL'): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: moeda }).format(valor);
}

export const comDesconto = (preco: number, percentual = 0): number =>
  Math.round(preco * (1 - percentual / 100) * 100) / 100;

export function situacaoDe(produto: Produto, limite?: number): Situacao {
  if (produto.estoque === 0) {
    return 'esgotado';
  }
  return produto.estoque <= (limite ?? 5) ? 'ultimas' : 'disponivel';
}
