import { Component, inject } from '@angular/core';
import { CarrinhoService } from './carrinho.service';

@Component({
  selector: 'app-pagina-carrinho',
  template: '<h2>Carrinho</h2><p>{{ servico.itens().length }} itens - total R$ {{ servico.total }}</p>'
})
export class PaginaCarrinho {
  servico = inject(CarrinhoService);
}
