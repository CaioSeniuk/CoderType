import { Component, input, output } from '@angular/core';
import { Produto } from './core/produto';
import { formatarPreco, situacaoDe } from './core/precos';

@Component({
  selector: 'app-cartao-produto',
  template: `
    <h3>{{ produto().nome }}</h3>
    <p>{{ preco() }} - {{ situacao() }}</p>
    <button [disabled]="situacao() === 'esgotado'" (click)="adicionar.emit(produto())">
      Adicionar
    </button>
  `
})
export class CartaoProduto {
  produto = input.required<Produto>();
  adicionar = output<Produto>();

  preco() {
    return formatarPreco(this.produto().preco);
  }

  situacao() {
    return situacaoDe(this.produto());
  }
}
