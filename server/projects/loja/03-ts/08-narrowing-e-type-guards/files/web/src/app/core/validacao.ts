import { Produto } from './produto';

export function ehProduto(valor: unknown): valor is Produto {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }

  const v = valor as Record<string, unknown>;

  return typeof v['id'] === 'number'
    && typeof v['nome'] === 'string'
    && typeof v['preco'] === 'number';
}

export function lerProdutos(json: unknown): Produto[] {
  return Array.isArray(json) ? json.filter(ehProduto) : [];
}
