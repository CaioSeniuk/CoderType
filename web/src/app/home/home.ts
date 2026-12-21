import { afterNextRender, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LessonsService } from '../core/lessons.service';
import { fundo3d } from './fundo3d';
import { ProgressService } from '../core/progress.service';
import { I18nService } from '../core/i18n.service';
import { LanguageToggle } from '../core/language-toggle';

@Component({
  selector: 'app-home',
  imports: [RouterLink, LanguageToggle],
  template: `
    <canvas #fundo class="fundo" aria-hidden="true"></canvas>
    <!-- refração do vidro: desloca o que está atrás do elemento (só Chromium aplica url() em backdrop-filter) -->
    <svg class="filtros" aria-hidden="true"><filter id="vidro" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="ruido" />
      <feGaussianBlur in="ruido" stdDeviation="2" result="mapa" />
      <feDisplacementMap in="SourceGraphic" in2="mapa" scale="38" xChannelSelector="R" yChannelSelector="G" />
    </filter></svg>
    <div class="editor pagina" [class.refrata]="refrata">
      <header class="hero">
        <app-language-toggle />
        <h1 [attr.aria-label]="i18n.t('home.title') + ' ' + i18n.t('home.word')">{{ i18n.t('home.title') }} <b aria-hidden="true" [class.parado]="parado()"><span class="fantasma">{{ i18n.t('home.word') }}</span><span class="vivo">{{ estatico() ? i18n.t('home.word') : texto() }}</span></b></h1>
        <p>{{ i18n.t('home.subtitle') }}</p>
        <div class="acoes">
          <button class="botao primario" (click)="zip.click()" [title]="i18n.t('home.addTitle')">{{ i18n.t('home.addProject') }}</button>
          <input #zip type="file" accept=".zip,.yml,.yaml" hidden (change)="importar(zip)">
          <a class="botao" href="/api/template" download [title]="i18n.t('home.templateTitle')">{{ i18n.t('home.template') }}</a>
        </div>
      </header>
      @if (mensagem()) { <p class="aviso" role="alert">{{ mensagem() }}</p> }
      @if (licoes.projetos(); as projetos) {
        <h2 class="secao-titulo">{{ i18n.t('home.projects') }}</h2>
        <div class="cartoes">
          @for (p of projetos; track p.id) {
            <a class="cartao" [routerLink]="progresso.retomar(p)" (click)="$any($event.currentTarget).style.viewTransitionName = 'projeto'">
              <h3>{{ i18n.pick(p.name) }}</h3>
              <p>{{ i18n.pick(p.resumo) }}</p>
              @if (progresso.ondeParou(p); as o) {
                <p class="continuar">{{ i18n.t('home.resume', { stack: i18n.pick(o.stack.name), n: o.etapa, title: i18n.pick(o.stack.steps[o.etapa - 1].title) }) }}</p>
                <div class="barra"><i [style.width.%]="o.etapa / o.stack.steps.length * 100"></i></div>
              }
              <div class="chips">
                @for (s of p.stacks; track s.id) { <span>{{ i18n.pick(s.name) }}</span> }
              </div>
            </a>
          }
        </div>
      } @else if (licoes.erro()) {
        <p>{{ i18n.t('home.loadError') }}</p>
      } @else {
        <p>{{ i18n.t('home.loadingProjects') }}</p>
      }
    </div>
  `
})
export class Home {
  licoes = inject(LessonsService);
  progresso = inject(ProgressService);
  protected readonly i18n = inject(I18nService);
  mensagem = signal('');
  fundo = viewChild.required<ElementRef<HTMLCanvasElement>>('fundo');
  protected texto = signal('');
  protected estatico = signal(false); // reduced motion: show the whole word, no animation
  protected parado = signal(false);
  protected refrata = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands.some(b => b.brand === 'Chromium') ?? false;

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      let parar = () => {}, fim = false;
      destroy.onDestroy(() => { fim = true; parar(); });
      // sem WebGL a tela fica só sem o fundo
      fundo3d(this.fundo().nativeElement).then(p => { if (fim) p(); else parar = p; }, () => {});
      void this.digitar(() => !fim);
    });
  }

  // digita, espera piscando e apaga, em loop
  private async digitar(vivo: () => boolean) {
    const sono = (ms: number) => new Promise(r => setTimeout(r, ms));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.parado.set(true); this.estatico.set(true); return; }
    while (vivo()) {
      const palavra = this.i18n.t('home.word'); // re-read each cycle: follows a language switch
      this.parado.set(false);
      for (let i = 1; i <= palavra.length && vivo(); i++) {
        this.texto.set(palavra.slice(0, i));
        await sono(60 + Math.random() * 110);
      }
      this.parado.set(true); await sono(2600); this.parado.set(false);
      for (let i = palavra.length - 1; i >= 0 && vivo(); i--) { this.texto.set(palavra.slice(0, i)); await sono(35); }
      await sono(450);
    }
  }

  importar(campo: HTMLInputElement) {
    const zip = campo.files?.[0];
    campo.value = ''; // deixa escolher o mesmo arquivo de novo
    if (!zip) return;
    this.mensagem.set('');
    this.licoes.importar(zip).subscribe({
      error: e => this.mensagem.set(typeof e.error === 'string' ? e.error : this.i18n.t('home.importError'))
    });
  }
}
