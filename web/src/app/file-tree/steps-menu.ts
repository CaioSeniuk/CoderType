import { Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProgressService } from '../core/progress.service';
import { I18nService } from '../core/i18n.service';
import { Icon } from '../core/icon';
import { Localized, titleKey } from '../core/i18n';
import { Project, Stack } from '../core/models';

@Component({
  selector: 'app-steps-menu',
  imports: [RouterLink, Icon],
  template: `
    @let p = projeto();
    @let a = progresso.andamento(p);
    <nav class="menu" [attr.aria-label]="i18n.t('tree.stepsLabel')">
      <header>
        <h2>{{ i18n.pick(p.name) }}</h2>
        <div class="barra"><i [style.width.%]="a.feitas / a.total * 100"></i></div>
        <small>{{ i18n.t('tree.done', { n: a.feitas, total: a.total }) }}</small>
      </header>
      <div class="lista">
        @for (g of areas(p); track $index) {
          <p class="area">{{ i18n.pick(g.nome) }}</p>
          @for (st of g.stacks; track st.id) {
            <details [open]="st.id === stackId()">
              <summary>{{ i18n.pick(st.name) }} <small>{{ progresso.feitasDa(p.id, st) }}/{{ st.steps.length }}</small><app-icon name="open" /></summary>
              @for (e of st.steps; track $index; let i = $index) {
                @let feita = progresso.concluida(p.id, st.id, e.title);
                @let iniciada = !feita && progresso.temRascunho(p.id, st.id, e.title);
                @let livre = progresso.etapaAberta(p.id, st, i + 1) === i + 1;
                <a [routerLink]="livre ? ['/projeto', p.id, st.id, i + 1] : null" (click)="livre && escolhida.emit()" [class.feita]="feita"
                   [class.fechada]="!livre" [attr.aria-disabled]="!livre || null" [title]="livre ? '' : i18n.t('tree.locked')"
                   [attr.aria-current]="st.id === stackId() && i + 1 === numero() ? 'step' : null">
                  <span class="tecla">@if (feita) { <app-icon name="check" /> } @else { {{ i + 1 }} }</span>
                  <span>{{ i18n.pick(e.title) }}</span>
                  @if (feita) { <span class="so-leitor">{{ i18n.t('tree.stepDone') }}</span> }
                  @if (!livre) { <app-icon name="lock" /><span class="so-leitor">{{ i18n.t('tree.locked') }}</span> }
                  @if (iniciada) { <small>{{ i18n.t('tree.stepStarted') }}</small> }
                </a>
              }
            </details>
          }
        }
      </div>
      <a class="botao" [href]="'/api/projects/' + encode(p.id) + '/download'" download [title]="i18n.t('tree.downloadTitle')"><app-icon name="download" />{{ i18n.t('tree.download') }}</a>
    </nav>
  `
})
export class StepsMenu {
  protected readonly progresso = inject(ProgressService);
  protected readonly i18n = inject(I18nService);
  projeto = input.required<Project>();
  stackId = input<string>();
  numero = input<number>();
  escolhida = output<void>();
  protected encode = encodeURIComponent;

  protected areas(p: Project) {
    const grupos: { nome: Localized; stacks: Stack[] }[] = [];
    for (const s of p.stacks) {
      const ultimo = grupos.at(-1);
      if (ultimo && titleKey(ultimo.nome) === titleKey(s.area)) ultimo.stacks.push(s);
      else grupos.push({ nome: s.area, stacks: [s] });
    }
    return grupos;
  }
}
