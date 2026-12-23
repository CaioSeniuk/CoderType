import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { projectRoute } from './file-tree/arquivos';
import { FileTree } from './file-tree/file-tree';
import { Icon } from './core/icon';
import { LanguageToggle } from './core/language-toggle';
import { I18nService } from './core/i18n.service';
import { LessonsService } from './core/lessons.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, FileTree, Icon, LanguageToggle],
  template: `
    <div class="layout">
      <header class="titulo">
        @if (projeto()) { <button class="icone" (click)="arvore.set(!arvore())" [title]="i18n.t('app.toggleTree')" [attr.aria-label]="i18n.t('app.toggleTree')" [attr.aria-expanded]="arvore()"><app-icon name="panel" /></button> }
        <a class="marca" routerLink="/"><span aria-hidden="true">C_</span>CoderType</a>
        @if (projeto(); as p) { <span class="nome">{{ i18n.pick(p.name) }}</span> } @else if (naHome()) { <span class="nome">{{ i18n.t('home.projects') }}</span> }
        <app-language-toggle />
      </header>
      <div class="corpo">
        <main><router-outlet /></main>
        @if (arvore() && !naHome()) { <app-file-tree /> }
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
  projeto = computed(() => {
    const id = projectRoute(this.url())?.id;
    return this.licoes.projetos()?.find(p => p.id === id);
  });
  arvore = signal(matchMedia('(min-width: 900px)').matches);
}
