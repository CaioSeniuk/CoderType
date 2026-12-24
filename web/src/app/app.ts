import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { projectRoute } from './file-tree/arquivos';
import { StepsMenu } from './file-tree/steps-menu';
import { Icon } from './core/icon';
import { LanguageToggle } from './core/language-toggle';
import { I18nService } from './core/i18n.service';
import { LessonsService } from './core/lessons.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, StepsMenu, Icon, LanguageToggle],
  template: `
    <div class="layout">
      <header class="titulo">
        @if (projeto()) { <button class="icone" (click)="menu.set(!menu())" [title]="i18n.t('app.toggleTree')" [attr.aria-label]="i18n.t('app.toggleTree')" [attr.aria-expanded]="menu()"><app-icon name="panel" /></button> }
        <a class="marca" routerLink="/"><span aria-hidden="true">C_</span>CoderType</a>
        @if (projeto(); as p) { <span class="nome">{{ i18n.pick(p.name) }}</span> } @else if (naHome()) { <span class="nome">{{ i18n.t('home.projects') }}</span> }
        <app-language-toggle />
      </header>
      <div class="corpo">
        @if (menu() && projeto(); as p) { <app-steps-menu [projeto]="p" [stackId]="rota()?.stackId" [numero]="rota()?.numero" (escolhida)="aoEscolher()" /> }
        <main><router-outlet /></main>
      </div>
    </div>
  `
})
export class App {
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18nService);
  private licoes = inject(LessonsService);
  private url = toSignal(this.router.events.pipe(map(() => this.router.url)), { initialValue: '/' });
  naHome = computed(() => this.url() === '/');
  rota = computed(() => projectRoute(this.url()));
  projeto = computed(() => this.licoes.projetos()?.find(p => p.id === this.rota()?.id));
  menu = signal(false);

  // on narrow screens the menu covers the lesson
  aoEscolher(): void {
    if (!matchMedia('(min-width: 900px)').matches) this.menu.set(false);
  }
}
