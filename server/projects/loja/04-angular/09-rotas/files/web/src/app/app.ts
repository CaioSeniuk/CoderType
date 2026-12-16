import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NOME_LOJA } from './core/config';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <header>
      <h1>{{ nome }}</h1>
      <nav>
        <a routerLink="/">Vitrine</a> |
        <a routerLink="/carrinho">Carrinho</a> |
        <a routerLink="/cadastro">Novo produto</a>
      </nav>
    </header>
    <router-outlet />
  `
})
export class App {
  nome = NOME_LOJA;
}
