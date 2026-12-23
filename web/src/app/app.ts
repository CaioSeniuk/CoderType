import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { projectRoute } from './file-tree/arquivos';
import { FileTree } from './file-tree/file-tree';
import { LanguageToggle } from './core/language-toggle';
import { I18nService } from './core/i18n.service';
import { LessonsService } from './core/lessons.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, FileTree, LanguageToggle],
  template: `
    <div class="layout">
      <header class="titulo">
        @if (projeto()) { <button class="icone" (click)="arvore.set(!arvore())" [title]="i18n.t('app.toggleTree')" [attr.aria-label]="i18n.t('app.toggleTree')" [attr.aria-expanded]="arvore()"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2.25" y="2.25" width="13.5" height="13.5" rx="1.5"/><path d="M6.75 2.25v13.5"/></svg></button> }
        <a class="marca" routerLink="/"><span aria-hidden="true">C_</span>CoderType</a>
        @if (projeto(); as p) { <span class="nome">{{ i18n.pick(p.name) }}</span> }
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
