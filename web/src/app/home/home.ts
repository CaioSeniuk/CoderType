import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LessonsService } from '../core/lessons.service';
import { fundo3d } from './fundo3d';
import { ProgressService } from '../core/progress.service';
import { I18nService } from '../core/i18n.service';
import { Icon } from '../core/icon';
import { Project } from '../core/models';
import { TypingEditor } from '../project/typing-editor';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, TypingEditor],
  template: `
    <canvas #fundo class="fundo" aria-hidden="true"></canvas>
    <div class="editor pagina">
      <header class="hero">
        <h1 [attr.aria-label]="i18n.t('home.title') + ' ' + i18n.t('home.word')">{{ i18n.t('home.title') }} <b aria-hidden="true" [class.parado]="parado()"><span class="fantasma">{{ i18n.t('home.word') }}</span><span class="vivo">{{ estatico() ? i18n.t('home.word') : texto() }}</span></b></h1>
        <p>{{ i18n.t('home.subtitle') }}</p>
      </header>
      @if (licoes.projetos()) {
        <div class="colunas">
          <section>
            @if (destaque(); as p) {
              @let o = progresso.ondeParou(p);
              @let a = progresso.andamento(p);
              <h2 class="rotulo">{{ i18n.t(o ? 'home.resumeLabel' : 'home.startLabel') }}</h2>
              <a class="cartao destaque" [class.feito]="a.feitas === a.total" [routerLink]="progresso.retomar(p)" (click)="crescer($event)">
                <h3>{{ i18n.pick(p.name) }}</h3>
                <p>{{ i18n.pick(p.resumo) }}</p>
                <p class="continuar">{{ a.feitas === a.total ? i18n.t('home.finished') : o ? i18n.t('home.resume', { stack: i18n.pick(o.stack.name), n: o.etapa, title: i18n.pick(o.stack.steps[o.etapa - 1].title) }) : proxima(p) }}</p>
                <div class="barra"><i [style.width.%]="a.feitas / a.total * 100"></i></div>
                <p class="etapas">{{ i18n.t('home.steps', { n: a.feitas, total: a.total }) }}</p>
                <div class="chips">@for (s of p.stacks; track s.id) { <span>{{ i18n.pick(s.name) }}</span> }</div>
                <span class="botao primario">{{ i18n.t(a.feitas === a.total ? 'home.review' : o ? 'home.continue' : 'home.start') }}</span>
              </a>
            } @else {
              <h2 class="rotulo">{{ i18n.t('home.startLabel') }}</h2>
              <div class="cartao destaque vazio">
                <h3>{{ i18n.t('home.first') }}</h3>
                <ol><li>{{ i18n.t('home.first1') }}</li><li>{{ i18n.t('home.first2') }}</li><li>{{ i18n.t('home.first3') }}</li></ol>
                <button class="botao primario" (click)="abrir()">{{ i18n.t('home.addProject') }}</button>
                <a class="botao" href="/api/template" download [title]="i18n.t('home.templateTitle')">{{ i18n.t('home.template') }}</a>
              </div>
            }
          </section>
          <section class="previa">
            <h2 class="rotulo">{{ i18n.t('home.previewLabel') }}</h2>
            <div class="ide">
              <div class="ide-abas">
                <span class="aba"><app-icon name="code" />{{ amostra().arquivo }}</span>
                <small role="status" [class.ok]="pronto()">{{ i18n.t(pronto() ? 'project.fileOk' : 'home.tryIt') }}</small>
              </div>
              <div class="previa-codigo"><app-typing-editor #ed chave="" [codigo]="amostra().codigo" [demo]="amostra().inicio" (cursor)="pronto.set(!ed.resumo().erro && !ed.resumo().faltam)" /></div>
            </div>
          </section>
        </div>
        @if (destaque()) {
          <section class="outros">
            <header>
              <h2>{{ i18n.t('home.others') }}</h2>@if (outros().length) { <small>{{ outros().length }}</small> }
              <span class="acoes">
                <button class="botao" (click)="abrir()">{{ i18n.t('home.addProject') }}</button>
                <a class="botao" href="/api/template" download [title]="i18n.t('home.templateTitle')">{{ i18n.t('home.template') }}</a>
              </span>
            </header>
            <div class="cartoes">
              @for (p of outros(); track p.id) {
                @let a = progresso.andamento(p);
                <a class="cartao" [class.feito]="a.feitas === a.total" [class.novo]="!progresso.ondeParou(p)" [routerLink]="progresso.retomar(p)" (click)="crescer($event)">
                  <h3>{{ i18n.pick(p.name) }}<app-icon name="next" /></h3>
                  <p class="continuar">{{ a.feitas === a.total ? i18n.t('home.finished') : proxima(p) }}</p>
                  <div class="chips">@for (s of p.stacks; track s.id) { <span>{{ i18n.pick(s.name) }}</span> }</div>
                  <div class="barra"><i [style.width.%]="a.feitas / a.total * 100"></i></div>
                  <p class="etapas">{{ i18n.t('home.steps', { n: a.feitas, total: a.total }) }}</p>
                </a>
              }
            </div>
          </section>
        }
      } @else {
        <p>{{ i18n.t(licoes.erro() ? 'home.loadError' : 'home.loadingProjects') }}</p>
      }
    </div>

    <dialog #janela class="importar" aria-labelledby="importar-titulo">
      <header>
        <div>
          <h2 id="importar-titulo">{{ i18n.t(lendo() ? 'home.reading' : mensagem() ? 'home.failed' : 'home.addProject') }}</h2>
          <p>{{ i18n.t(lendo() ? 'home.readingHint' : mensagem() ? 'home.failedHint' : 'home.importHint') }}</p>
        </div>
        <button class="icone" (click)="janela.close()" [attr.aria-label]="i18n.t('home.cancel')"><app-icon name="close" /></button>
      </header>
      @if (lendo() || mensagem()) {
        <p class="arquivo" [class.falhou]="mensagem()"><app-icon [name]="mensagem() ? 'error' : 'file'" />{{ nomeArquivo() }}</p>
      }
      @if (lendo()) { <progress [attr.aria-label]="i18n.t('home.reading')"></progress> }
      @if (mensagem()) { <p class="aviso" role="alert">{{ mensagem() }}</p> }
      <!-- the input covers the whole area, so the browser itself handles both the click and the dropped file -->
      <label class="envio" [hidden]="lendo()">
        <app-icon name="upload" />
        <strong>{{ i18n.t('home.drop') }}</strong>
        <small>{{ i18n.t('home.format') }}</small>
        <span class="botao primario">{{ i18n.t(mensagem() ? 'home.chooseOther' : 'home.choose') }}</span>
        <input #zip type="file" accept=".zip,.yml,.yaml" (change)="importar(zip)">
      </label>
      <footer>
        <a class="botao" href="/api/template" download [title]="i18n.t('home.templateTitle')">{{ i18n.t('home.template') }}</a>
        <button class="botao" (click)="janela.close()">{{ i18n.t('home.cancel') }}</button>
      </footer>
    </dialog>
  `
})
export class Home {
  licoes = inject(LessonsService);
  progresso = inject(ProgressService);
  protected readonly i18n = inject(I18nService);
  mensagem = signal('');
  fundo = viewChild.required<ElementRef<HTMLCanvasElement>>('fundo');
  private letras = signal(0);
  protected texto = computed(() => this.i18n.t('home.word').slice(0, this.letras())); // follows a language switch at once
  protected estatico = signal(false); // reduced motion: show the whole word, no animation
  protected parado = signal(false);
  protected lendo = signal(false);
  protected nomeArquivo = signal('');
  private janela = viewChild.required<ElementRef<HTMLDialogElement>>('janela');
  protected destaque = computed(() => { const ps = this.licoes.projetos(); return ps && (this.progresso.maisRecente(ps) ?? ps[0]); });
  protected outros = computed(() => this.licoes.projetos()?.filter(p => p !== this.destaque()) ?? []);
  protected pronto = signal(false);
  protected amostra = computed(() => {
    const [classe, metodo, preco, qtd] = this.i18n.t('home.sampleNames').split(' ');
    const inicio = `public static class ${classe}
{
    public static decimal ${metodo}(decimal ${preco}, int ${qtd})
    {
        if (${qtd} >= 10)
        {
            return ${preco} * 0.90m;
        }
        else if (${qtd}`;
    const codigo = `${inicio} >= 5)
        {
            return ${preco} * 0.95m;
        }

        return ${preco};
    }
}`;
    return { arquivo: classe + '.cs', inicio, codigo };
  });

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
      this.parado.set(false);
      for (let i = 1; i <= this.i18n.t('home.word').length && vivo(); i++) {
        this.letras.set(i);
        await sono(60 + Math.random() * 110);
      }
      this.letras.set(Infinity);
      this.parado.set(true); await sono(2600); this.parado.set(false);
      for (let i = this.texto().length - 1; i >= 0 && vivo(); i--) { this.letras.set(i); await sono(35); }
      await sono(450);
    }
  }

  protected proxima(p: Project): string {
    const o = this.progresso.ondeParou(p);
    return o
      ? this.i18n.t('home.next', { title: this.i18n.pick(o.stack.steps[o.etapa - 1].title) })
      : this.i18n.t('home.startsWith', { title: this.i18n.pick(p.stacks[0].steps[0].title) });
  }

  // the clicked card grows into the project page (view transition)
  protected crescer(e: Event): void {
    (e.currentTarget as HTMLElement).style.viewTransitionName = 'projeto';
  }

  protected abrir(): void {
    if (!this.lendo()) this.mensagem.set('');
    this.janela().nativeElement.showModal();
  }

  importar(campo: HTMLInputElement) {
    const zip = campo.files?.[0];
    campo.value = ''; // deixa escolher o mesmo arquivo de novo
    if (!zip) return;
    this.mensagem.set('');
    this.nomeArquivo.set(zip.name);
    this.lendo.set(true);
    const janela = this.janela().nativeElement;
    this.licoes.importar(zip).subscribe({
      next: () => { this.lendo.set(false); janela.close(); },
      error: e => {
        this.lendo.set(false);
        this.mensagem.set(typeof e.error === 'string' ? e.error : this.i18n.t('home.importError'));
        if (!janela.open) janela.showModal(); // closed while reading: the reason must still be seen
      }
    });
  }
}
