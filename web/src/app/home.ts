import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LicoesService } from './licoes.service';
import { ProgressoService } from './progresso.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <div class="abas"><span class="aba on">Início</span></div>
    <div class="editor pagina">
      <h1>Escolha um projeto</h1>
      @if (licoes.projetos(); as projetos) {
        <div class="cartoes">
          @for (p of projetos; track p.id) {
            <a class="cartao" [routerLink]="progresso.retomar(p)">
              <h3>{{ p.name }}</h3>
              <p>{{ p.resumo }}</p>
              @if (progresso.ondeParou(p); as o) {
                <p class="continuar">Continuar de: {{ o.stack.name }} · etapa {{ o.etapa }} · {{ o.stack.steps[o.etapa - 1].title }}</p>
              }
              <div class="chips">
                @for (s of p.stacks; track s.id) { <span>{{ s.name }}</span> }
              </div>
            </a>
          }
        </div>
      } @else if (licoes.erro()) {
        <p>Não foi possível carregar as lições. Tente recarregar a página.</p>
      } @else {
        <p>Carregando projetos...</p>
      }
    </div>
  `
})
export class Home {
  licoes = inject(LicoesService);
  progresso = inject(ProgressoService);
}
