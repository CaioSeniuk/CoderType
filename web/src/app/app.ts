import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { FileTree } from './file-tree/file-tree';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, FileTree],
  template: `
    <div class="layout">
      @if (!naHome()) {
      <header class="titulo">
        <span class="semaforo">
          <button class="fechar" (click)="fechar()" title="Fechar" aria-label="Fechar a aba"><svg viewBox="0 0 10 10" fill="none"><path d="M2.5 2.5l5 5m0-5l-5 5"/></svg></button>
          <a class="inicio" routerLink="/" title="Início" aria-label="Voltar ao início"><svg viewBox="0 0 10 10" fill="none"><path d="M2 5h6"/></svg></a>
          <button class="tela" (click)="telaCheia()" title="Tela cheia" aria-label="Alternar tela cheia"><svg viewBox="0 0 10 10" fill="none"><path d="M2 2h6v6H2z"/><path d="M2 2l6 6H2z" fill="currentColor"/></svg></button>
        </span>
        <a class="marca" routerLink="/">Coder<b>Type</b></a>
        @if (!naHome()) { <button class="icone" (click)="arvore.set(!arvore())" aria-label="Projetos e etapas" [attr.aria-expanded]="arvore()">☰</button> }
      </header>
      }
      <div class="corpo">
        <main><router-outlet /></main>
        @if (arvore() && !naHome()) { <app-file-tree /> }
      </div>
    </div>
  `
})
export class App {
  private readonly router = inject(Router);
  naHome = toSignal(this.router.events.pipe(map(() => this.router.url === '/')), { initialValue: true });
  arvore = signal(matchMedia('(min-width: 900px)').matches);

  fechar(): void {
    window.close();
    location.replace('about:blank');
  }

  telaCheia(): void {
    // o navegador pode recusar (ex.: sem gesto do usuário); nada a fazer além de não quebrar
    const pedido = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    pedido.catch(() => {});
  }
}
