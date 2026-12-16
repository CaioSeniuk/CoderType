import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { LicoesService } from './licoes.service';
import { ProgressoService } from './progresso.service';
import { Projeto, Stack } from './modelos';

@Component({
  selector: 'app-arvore',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="arvore" aria-label="Projetos e etapas">
      <a routerLink="/" routerLinkActive="ativo" [routerLinkActiveOptions]="{ exact: true }">⌂ Início</a>
      @for (p of licoes.projetos(); track p.id) {
        <details [open]="url().startsWith('/projeto/' + p.id)">
          <summary class="proj"><a [routerLink]="progresso.retomar(p)">{{ p.name }}</a></summary>
          <div class="filhos">
            @for (a of areas(p); track a.nome) {
              <p class="area">{{ a.nome }}</p>
              @for (st of a.stacks; track st.id) {
                <details [open]="url().startsWith('/projeto/' + p.id + '/' + st.id + '/')">
                  <summary>{{ st.name }} <small>{{ progresso.feitasDa(p.id, st) }}/{{ st.steps.length }}</small></summary>
                  <div class="filhos">
                    @for (e of st.steps; track $index; let i = $index) {
                      <a routerLinkActive="ativo" [routerLink]="['/projeto', p.id, st.id, i + 1]">
                        {{ progresso.concluida(p.id, st.id, e.title) ? '✓' : progresso.temRascunho(p.id, st.id, e.title) ? '✎' : '·' }} {{ i + 1 }}. {{ e.title }}
                      </a>
                    }
                  </div>
                </details>
              }
            }
          </div>
        </details>
      }
    </nav>
  `
})
export class Arvore {
  licoes = inject(LicoesService);
  progresso = inject(ProgressoService);
  private router = inject(Router);
  url = toSignal(this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });

  // Agrupa stacks vizinhas da mesma área (Back-end, Banco de dados, Front-end)
  areas(p: Projeto) {
    const grupos: { nome: string; stacks: Stack[] }[] = [];
    for (const s of p.stacks) {
      const ultimo = grupos.at(-1);
      if (ultimo?.nome === s.area) ultimo.stacks.push(s);
      else grupos.push({ nome: s.area, stacks: [s] });
    }
    return grupos;
  }
}
