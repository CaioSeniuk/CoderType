import { Produto } from './produto';

export interface ItemCarrinho {
  produto: Produto;
  quantidade: number;
}

export class Carrinho {
  private itens: ItemCarrinho[] = [];

  constructor(public readonly cliente: string) {}

  adicionar(produto: Produto, quantidade = 1): void {
    if (quantidade <= 0) {
      throw new Error('Quantidade invalida');
    }

    const existente = this.itens.find(i => i.produto.id === produto.id);

    if (existente) {
      existente.quantidade += quantidade;
    } else {
      this.itens.push({ produto, quantidade });
    }
  }

  get total(): number {
    return this.itens.reduce((soma, i) => soma + i.produto.preco * i.quantidade, 0);
  }

  get quantidadeTotal(): number {
    return this.itens.reduce((soma, i) => soma + i.quantidade, 0);
  }
}
