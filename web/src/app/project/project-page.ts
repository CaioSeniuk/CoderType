import { Component, DestroyRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { canAdvance, markFile, nextStep, prevStep } from './navigation';
import { TypingEditor } from './typing-editor';
import { panelWidth } from './panel';
import { FileTree } from '../file-tree/file-tree';
import { Icon } from '../core/icon';
import { stepNumber } from '../core/etapas';
import { SourceFile, Step } from '../core/models';
import { LessonsService } from '../core/lessons.service';
import { ProgressService } from '../core/progress.service';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-project-page',
  imports: [TypingEditor, FileTree, Icon, RouterLink],
  templateUrl: './project-page.html',
  host: { '(document:keydown)': 'tecla($event)' }
})
export class ProjectPage {
  protected readonly licoes = inject(LessonsService);
  protected readonly progresso = inject(ProgressService);
  protected readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  id = input.required<string>();
  stackId = input('');
  numero = input('');

  protected projeto = computed(() => this.licoes.projetos()?.find(p => p.id === this.id()));
  private t = computed(() => Math.max(0, this.projeto()?.stacks.findIndex(s => s.id === this.stackId()) ?? 0));
  protected stack = computed(() => this.projeto()?.stacks[this.t()]);
  protected s = computed(() => stepNumber(this.numero(), this.stack()?.steps.length ?? 1) - 1);
  protected etapa = computed(() => this.stack()?.steps[this.s()]);
  protected f = signal(0);
  protected arquivo = computed(() => this.etapa()?.files[this.f()]);
  private chaveDe = (a: SourceFile) => this.progresso.chaveRascunho(this.id(), this.stack()?.id ?? '', this.etapa()?.title ?? '', a.path);
  protected chave = computed(() => { const a = this.arquivo(); return a ? this.chaveDe(a) : ''; });

  protected mensagem = signal('');
  protected pos = signal({ n: 1, col: 1 });
  protected aba = signal<'etapa' | 'sintaxe'>('etapa');
  protected aberto = signal(true);
  protected guia = signal(true);
  protected largura = signal(panelWidth(440, innerWidth));
  private arrasto: { x: number; largura: number } | null = null;

  private digitacao = viewChild(TypingEditor);

  private feitos = signal<number[]>([]);
  protected feita = (e: Step) => this.progresso.concluida(this.id(), this.stack()?.id ?? '', e.title);
  protected concluida = computed(() => { const e = this.etapa(); return !!e && this.feita(e); });
  // a finished step opens empty again: nothing is missing until the learner types
  protected resumo = computed(() => { const d = this.digitacao(); return d && (d.digitado() || !this.concluida()) ? d.resumo() : null; });
  protected faltam = computed(() =>
    this.concluida() ? [] : (this.etapa()?.files ?? []).filter((_, i) => i !== this.f() && !this.feitos().includes(i)).map(a => this.nome(a.path)));

  protected proximo = computed(() => { const p = this.projeto(); return p?.stacks.length ? nextStep(p, this.t(), this.s()) : null; });
  protected anterior = computed(() => { const p = this.projeto(); return p?.stacks.length ? prevStep(p, this.t(), this.s()) : null; });

  constructor() {
    inject(DestroyRef).onDestroy(() => document.body.classList.remove('zoom'));
    effect(() => {
      const st = this.stack(), pedida = this.s() + 1;
      if (st) untracked(() => {
        const etapa = this.progresso.etapaAberta(this.id(), st, pedida);
        if (etapa === pedida) this.progresso.lembrar(this.id(), st.id, etapa);
        else this.router.navigate(['/projeto', this.id(), st.id, etapa], { replaceUrl: true }); // typed or old link to a locked step
      });
    });
    effect(() => {
      const e = this.etapa();
      untracked(() => this.recomecar(e));
    });
  }

  protected nome(caminho: string): string {
    return caminho.split('/').pop()!;
  }

  protected tecla(e: KeyboardEvent): void {
    if (e.shiftKey && e.key === 'Escape') {
      e.preventDefault();
      this.zoom();
    }
    if (e.ctrlKey && (e.code === 'Backquote' || e.key === '`')) {
      e.preventDefault();
      this.aberto.update(v => !v);
    }
  }

  protected zoom(): void {
    document.body.classList.toggle('zoom');
  }

  protected comecarRedimensionar(e: PointerEvent): void {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    this.arrasto = { x: e.clientX, largura: this.largura() };
  }

  protected redimensionar(e: PointerEvent): void {
    if (!this.arrasto) return;
    const nova = this.arrasto.largura + e.clientX - this.arrasto.x;
    this.largura.set(panelWidth(nova, innerWidth));
    if (!e.buttons) this.arrasto = null;
  }

  protected proximoArquivo(): void {
    this.abrirArquivo((this.f() + 1) % this.etapa()!.files.length);
  }

  protected abrirArquivo(i: number): void {
    if (i < 0) return;
    this.f.set(i);
    this.mensagem.set('');
  }

  // a file of this same step: its link does not change the address
  protected escolherArquivo(path: string): void {
    this.abrirArquivo(this.etapa()!.files.findIndex(a => a.path === path));
  }

  protected repetir(): void {
    this.feitos.update(l => markFile(l, this.f(), false));
    this.mensagem.set('');
    this.digitacao()?.reiniciar();
  }

  protected aoMudar(pos: { n: number; col: number }): void {
    this.pos.set(pos);
    const r = this.digitacao()?.resumo();
    if (!(r?.erro || r?.faltam) || !this.feitos().includes(this.f())) return;
    this.feitos.update(l => markFile(l, this.f(), false));
    this.mensagem.set('');
  }

  protected aoConcluirArquivo(): void {
    this.feitos.update(l => markFile(l, this.f(), true));
    if (this.feitos().length < this.etapa()!.files.length) {
      this.mensagem.set(this.i18n.t('project.fileDone'));
      return;
    }
    const salvou = this.progresso.concluir(this.id(), this.stack()!.id, this.etapa()!.title);
    if (salvou) this.etapa()!.files.forEach(f => this.progresso.guardar(this.chaveDe(f), ''));
    this.mensagem.set(this.i18n.t('project.stepDone'));
  }

  protected proxima(link: unknown[]): void {
    const r = this.digitacao()?.resumo();
    if (!canAdvance(this.concluida(), !r || !!r.erro || !!r.faltam || this.faltam().length > 0)) {
      this.mensagem.set(this.i18n.t('project.hasErrors'));
      return;
    }
    this.router.navigate(link);
  }

  private recomecar(e?: Step): void {
    this.f.set(0);
    this.feitos.set(e?.files.flatMap((a, i) => (this.progresso.rascunho(this.chaveDe(a)).trimEnd() === a.code.trimEnd() ? [i] : [])) ?? []);
    this.mensagem.set('');
  }
}
