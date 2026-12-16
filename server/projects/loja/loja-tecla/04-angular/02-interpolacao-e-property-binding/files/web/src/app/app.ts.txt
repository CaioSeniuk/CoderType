import { Component } from '@angular/core';
import { NOME_LOJA } from './core/config';
import { Vitrine } from './vitrine';

@Component({
  selector: 'app-root',
  imports: [Vitrine],
  template: '<header><h1>{{ nome }}</h1></header><app-vitrine />'
})
export class App {
  nome = NOME_LOJA;
}
