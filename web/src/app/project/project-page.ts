import { Component, DestroyRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { comparar, TypingError } from './comparar';
import { TypingEditor } from './typing-editor';
import { SourceFile, Step } from '../core/models';
import { LessonsService } from '../core/lessons.service';
import { ProgressService } from '../core/progress.service';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-project-page',
  imports: [TypingEditor, RouterLink],
  templateUrl: './project-page.html',
  host: { '(document:keydown)': 'tecla($event)' }
})
export class ProjectPage {
  protected readonly licoes = inject(LessonsService);
  private readonly progresso = inject(ProgressService);
  protected readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  id = input.required<string>();
  stackId = input('');
  numero = input('');

  protected projeto = computed(() => this.licoes.projetos()?.find(p => p.id === this.id()));
  private t = computed(() => Math.max(0, this.projeto()?.stacks.findIndex(s => s.id === this.stackId()) ?? 0));
  protected stack = computed(() => this.projeto()?.stacks[this.t()]);
  protected s = computed(() => Math.min(Math.max(0, (+this.numero() || 1) - 1), (this.stack()?.steps.length ?? 1) - 1));
  protected etapa = computed(() => this.stack()?.steps[this.s()]);
  protected f = signal(0);
  protected arquivo = computed(() => this.etapa()?.files[this.f()]);
  private chaveDe = (a: SourceFile) => this.progresso.chaveRascunho(this.id(), this.stack()?.id ?? '', this.etapa()?.title ?? '', a.path);
  protected chave = computed(() => { const a = this.arquivo(); return a ? this.chaveDe(a) : ''; });

  protected mensagem = signal('');
  protected pos = signal('1:1');
  protected aba = signal<'etapa' | 'sintaxe' | 'erros'>('etapa');
  protected aberto = signal(true);
  protected guia = signal(true);
  protected largura = signal(Math.round(innerWidth * 0.28));
  private arrasto: { x: number; largura: number } | null = null;

  private digitacao = viewChild(TypingEditor);

  private feitos = signal<number[]>([]);
  private verificar = signal(false);
  private diferencas = computed(() => {
    const d = this.digitacao(), a = this.arquivo();
    return d && a ? comparar(d.digitado(), a.code) : [{ linha: 0, dica: 'diff.missingLine' } as TypingError];
  });
  protected erros = computed(() => (this.verificar() ? this.diferencas().filter(x => x.linha) : []));
  protected faltam = computed(() => {
    if (!this.verificar()) return [];
    const arquivos = this.etapa()?.files ?? [];
    return arquivos.filter((_, i) => i !== this.f() && !this.feitos().includes(i)).map(a => this.nome(a.path));
  });
  protected mostrarErros = computed(() => this.erros().length > 0 || this.faltam().length > 0);
  protected abaAtiva = computed(() => (this.aba() === 'erros' && !this.mostrarErros() ? 'etapa' : this.aba()));

  protected proximo = computed(() => {
    const p = this.projeto(), st = this.stack();
    if (!p || !st) return null;
    if (this.s() < st.steps.length - 1) return ['/projeto', p.id, st.id, this.s() + 2];
    const seguinte = p.stacks[this.t() + 1];
    return seguinte ? ['/projeto', p.id, seguinte.id, 1] : null;
  });

  protected anterior = computed(() => {
    const p = this.projeto(), st = this.stack();
    if (!p || !st) return null;
    if (this.s() > 0) return ['/projeto', p.id, st.id, this.s()];
    const antes = p.stacks[this.t() - 1];
    return antes ? ['/projeto', p.id, antes.id, antes.steps.length] : null;
  });

  protected total = computed(() => this.projeto()?.stacks.reduce((n, st) => n + st.steps.length, 0) ?? 0);
  protected feitas = computed(() => this.projeto()?.stacks.reduce((n, st) => n + this.progresso.feitasDa(this.id(), st), 0) ?? 0);

  constructor() {
    inject(DestroyRef).onDestroy(() => document.body.classList.remove('zoom'));
    effect(() => {
      const st = this.stack();
      if (st) untracked(() => this.progresso.lembrar(this.id(), st.id, this.s() + 1));
    });
    effect(() => {
      const e = this.etapa();
      untracked(() => this.recomecar(e));
    });
  }

  protected nome(caminho: string): string {
    return caminho.split('/').pop()!;
  }

  protected abrir(aba: 'etapa' | 'sintaxe' | 'erros'): void {
    this.aba.set(aba);
    this.aberto.set(true);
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
    this.largura.set(Math.min(Math.max(nova, 220), innerWidth - 600)); // deixa espaço para o código e a árvore
    if (!e.buttons) this.arrasto = null;
  }

  protected proximoArquivo(): void {
    this.f.update(n => (n + 1) % this.etapa()!.files.length);
    this.verificar.set(false);
    this.mensagem.set('');
  }

  protected repetir(): void {
    this.feitos.update(l => l.filter(i => i !== this.f()));
    this.verificar.set(false);
    this.mensagem.set('');
    this.digitacao()?.reiniciar();
  }

  protected aoConcluirArquivo(): void {
    if (!this.feitos().includes(this.f())) this.feitos.update(l => [...l, this.f()]);
    if (this.feitos().length < this.etapa()!.files.length) {
      this.mensagem.set(this.i18n.t('project.fileDone'));
      return;
    }
    this.progresso.concluir(this.id(), this.stack()!.id, this.etapa()!.title);
    this.etapa()!.files.forEach(f => this.progresso.guardar(this.chaveDe(f), ''));
    this.mensagem.set(this.i18n.t('project.stepDone'));
  }

  protected proxima(link: unknown[]): void {
    this.verificar.set(true);
    if (this.mostrarErros()) {
      this.mensagem.set(this.i18n.t('project.hasErrors'));
      this.abrir('erros');
      return;
    }
    this.router.navigate(link);
  }

  private recomecar(e?: Step): void {
    this.f.set(0);
    this.feitos.set(e?.files.flatMap((a, i) => (this.progresso.rascunho(this.chaveDe(a)).trimEnd() === a.code.trimEnd() ? [i] : [])) ?? []);
    this.verificar.set(false);
    this.mensagem.set('');
  }
}
