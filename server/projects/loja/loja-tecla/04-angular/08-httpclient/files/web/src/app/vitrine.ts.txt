import { Component, inject, signal } from '@angular/core';
import { CarrinhoService } from './carrinho.service';
import { CartaoProduto } from './cartao-produto';
import { Produto } from './core/produto';
import { ProdutoService } from './produto.service';

@Component({
  selector: 'app-vitrine',
  imports: [CartaoProduto],
  templateUrl: './vitrine.html'
})
export class Vitrine {
  private servico = inject(CarrinhoService);
  private api = inject(ProdutoService);

  produtos = signal<Produto[]>([]);
  carrinho = this.servico.itens;

  constructor() {
    this.api.listar().subscribe(lista => this.produtos.set(lista));
  }

  adicionar(produto: Produto) {
    this.servico.adicionar(produto);
  }
}
