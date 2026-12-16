import { Injectable, signal } from '@angular/core';
import { Carrinho } from './core/carrinho';
import { Produto } from './core/produto';

@Injectable({ providedIn: 'root' })
export class CarrinhoService {
  private carrinho = new Carrinho('visitante');
  itens = signal<Produto[]>([]);

  adicionar(produto: Produto) {
    this.carrinho.adicionar(produto);
    this.itens.update(lista => [...lista, produto]);
  }

  get total() {
    return this.carrinho.total;
  }
}
