import { Component, signal } from '@angular/core';
import { CartaoProduto } from './cartao-produto';
import { Produto } from './core/produto';

@Component({
  selector: 'app-vitrine',
  imports: [CartaoProduto],
  templateUrl: './vitrine.html'
})
export class Vitrine {
  produtos = signal<Produto[]>([
    { id: 1, nome: 'Teclado Mecanico', preco: 199.9, estoque: 12, criadoEm: '', categoriaId: 1 },
    { id: 2, nome: 'Mouse Sem Fio', preco: 89.9, estoque: 0, criadoEm: '', categoriaId: 2 }
  ]);
  carrinho = signal<Produto[]>([]);

  adicionar(produto: Produto) {
    this.carrinho.update(lista => [...lista, produto]);
  }
}
