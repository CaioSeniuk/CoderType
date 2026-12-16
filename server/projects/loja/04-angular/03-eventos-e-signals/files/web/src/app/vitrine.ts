import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-vitrine',
  template: '<h2>{{ titulo }}</h2><p>{{ produto.nome }}</p><button (click)="adicionar()">Adicionar ({{ noCarrinho() }})</button>'
})
export class Vitrine {
  titulo = 'Destaque da semana';
  produto = { nome: 'Teclado Mecanico', preco: 199.9 };
  noCarrinho = signal(0);

  adicionar() {
    this.noCarrinho.update(valor => valor + 1);
  }
}
