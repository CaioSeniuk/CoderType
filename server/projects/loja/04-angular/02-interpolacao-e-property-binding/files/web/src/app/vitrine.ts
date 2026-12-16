import { Component } from '@angular/core';

@Component({
  selector: 'app-vitrine',
  template: '<h2>{{ titulo }}</h2><p [title]="produto.nome">{{ produto.nome }} por R$ {{ produto.preco }}</p>'
})
export class Vitrine {
  titulo = 'Destaque da semana';
  produto = { nome: 'Teclado Mecanico', preco: 199.9 };
}
