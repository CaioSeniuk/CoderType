import { Component, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Arvore } from './arvore';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, Arvore],
  template: `
    <div class="zed">
      <header class="titulo">
        <span class="semaforo">
          <button class="fechar" (click)="fechar()" title="Fechar" aria-label="Fechar a aba"><svg viewBox="0 0 10 10" fill="none"><path d="M2.5 2.5l5 5m0-5l-5 5"/></svg></button>
          <a class="inicio" routerLink="/" title="Início" aria-label="Voltar ao início"><svg viewBox="0 0 10 10" fill="none"><path d="M2 5h6"/></svg></a>
          <button class="tela" (click)="telaCheia()" title="Tela cheia" aria-label="Alternar tela cheia"><svg viewBox="0 0 10 10" fill="none"><path d="M2 2h6v6H2z"/><path d="M2 2l6 6H2z" fill="currentColor"/></svg></button>
        </span>
        <a class="marca" routerLink="/">Coder<b>Type</b></a>
        <button class="icone" (click)="arvore.set(!arvore())" aria-label="Projetos e etapas" [attr.aria-expanded]="arvore()">☰</button>
      </header>
      <div class="corpo">
        <main><router-outlet /></main>
        @if (arvore()) { <app-arvore /> }
      </div>
    </div>
  `
})
export class App {
  // Em telas estreitas a árvore começa fechada (abre sobre o conteúdo)
  arvore = signal(matchMedia('(min-width: 900px)').matches);

  // shortcut: o navegador só fecha abas abertas por script; nas outras, esvazia a aba (about:blank), a única saída permitida
  fechar(): void {
    window.close();
    location.replace('about:blank');
  }

  telaCheia(): void {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  }
}
