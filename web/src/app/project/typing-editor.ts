import { Component, ElementRef, afterNextRender, inject, computed, effect, input, output, signal, untracked, viewChild } from '@angular/core';
import { aoFechar, aoQuebrar, blankLineLength } from './indentar';
import { ProgressService } from '../core/progress.service';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-typing-editor',
  template: `<div class="editor-codigo" [style.--l]="linha()" (click)="clicar($event)"><div class="linha-atual"></div><div class="gutter" aria-hidden="true">@for (n of numeros(); track n) {<span [class.atual]="n - 1 === linha()">{{ n }}</span>}</div><pre class="codigo">@for (c of caracteres(); track $index) {<span [class]="classe($index)" [attr.data-i]="$index">{{ exibir(c, $index) }}</span>}@if (caret() >= texto().length) {<span class="cur"> </span>}</pre></div>
    <textarea #entrada [attr.aria-label]="i18n.t('editor.label')" spellcheck="false" autocomplete="off" autocapitalize="off"
      (input)="atualizar()" (keydown)="tecla($event)" (keyup)="atualizar()" (paste)="$event.preventDefault()"></textarea>`
})
export class TypingEditor {
  codigo = input.required<string>();
  chave = input.required<string>();
  concluido = output<void>();
  cursor = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly progresso = inject(ProgressService);
  protected readonly i18n = inject(I18nService);
  private readonly entrada = viewChild<ElementRef<HTMLTextAreaElement>>('entrada');
  readonly digitado = signal('');
  protected caret = signal(0);

  protected texto = computed(() => {
    const v = this.digitado(), alvo = this.codigo().split('\n'), linhas = v.split('\n');
    const k = linhas.length - 1, atual = linhas[k], T = alvo[k] ?? '';
    // linha com recuo diferente do alvo: completa a partir do texto sem recuo
    const semRecuo = !T.startsWith(atual) && T.trimStart().startsWith(atual.trimStart());
    const resto = semRecuo ? T.trimStart().slice(atual.trimStart().length) : T.slice(atual.length);
    return v + resto + (k < alvo.length - 1 ? '\n' + alvo.slice(k + 1).join('\n') : '');
  });
  protected caracteres = computed(() => this.texto().split(''));
  protected numeros = computed(() => Array.from({ length: this.texto().split('\n').length }, (_, i) => i + 1));
  protected linha = computed(() => this.digitado().slice(0, this.caret()).split('\n').length - 1);

  private guias = computed(() => {
    const linhas = this.texto().split('\n');
    const recuos = linhas.map(l => l.length - l.trimStart().length);
    const nivel = Math.min(4, ...recuos.filter(n => n > 0));
    const pos = new Set<number>();
    let inicio = 0;
    linhas.forEach((l, i) => {
      for (let k = 0; k < recuos[i]; k += nivel) pos.add(inicio + k);
      inicio += l.length + 1;
    });
    return pos;
  });

  constructor() {
    effect(() => {
      const chave = this.chave();
      this.codigo();
      untracked(() => this.definir(this.progresso.rascunho(chave)));
    });
    effect(() => {
      const linhas = this.digitado().slice(0, this.caret()).split('\n');
      this.cursor.emit(`${linhas.length}:${linhas.at(-1)!.length + 1}`);
    });
    afterNextRender(() => this.definir(this.digitado()));
  }

  reiniciar(): void {
    this.progresso.guardar(this.chave(), '');
    this.definir('');
  }

  private definir(texto: string): void {
    this.digitado.set(texto);
    this.caret.set(texto.length);
    const campo = this.entrada()?.nativeElement;
    if (campo) {
      campo.value = texto;
      campo.setSelectionRange(texto.length, texto.length);
      campo.focus();
    }
    if (texto && texto.trimEnd() === this.codigo().trimEnd()) this.concluido.emit();
  }

  exibir(c: string, i: number): string {
    if (c !== '\n') return c;
    return i < this.digitado().length ? ' \n' : '↵\n';
  }

  classe(i: number): string {
    const guia = this.guias().has(i) ? ' g' : '';
    if (i === this.caret()) return 'cur' + guia;
    return (i < this.digitado().length ? 't' : '') + guia;
  }

  tecla(e: KeyboardEvent): void {
    const campo = this.entrada()!.nativeElement;
    // only Makefiles keep real tabs (see the server's loader)
    const recuo = this.codigo().includes('\t') ? '\t' : '    ';
    if (e.key === 'Tab') {
      e.preventDefault();
      campo.setRangeText(recuo, campo.selectionStart, campo.selectionEnd, 'end');
      this.atualizar();
    } else if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
      e.preventDefault();
      const antes = campo.value.slice(0, campo.selectionStart);
      campo.setRangeText(aoQuebrar(antes, recuo), campo.selectionStart - blankLineLength(antes), campo.selectionEnd, 'end');
      this.atualizar();
    } else if (/^[})\]]$/.test(e.key) && !e.ctrlKey && !e.metaKey) {
      const n = aoFechar(campo.value.slice(0, campo.selectionStart));
      if (n && campo.selectionStart === campo.selectionEnd) campo.setRangeText('', campo.selectionStart - n, campo.selectionStart, 'end');
      setTimeout(() => this.atualizar());
    } else if (e.key === 'Escape') campo.blur();
    else setTimeout(() => this.atualizar());
  }

  clicar(e: MouseEvent): void {
    const campo = this.entrada()!.nativeElement;
    campo.focus();
    const i = (e.target as HTMLElement).dataset['i'];
    if (i !== undefined) {
      const p = Math.min(+i, campo.value.length);
      campo.setSelectionRange(p, p);
      this.atualizar();
    }
  }

  atualizar(): void {
    const campo = this.entrada()!.nativeElement;
    const mudou = campo.value !== this.digitado();
    this.digitado.set(campo.value);
    this.caret.set(campo.selectionStart);
    if (!mudou) return;
    this.progresso.guardar(this.chave(), campo.value);
    queueMicrotask(() => this.host.nativeElement.querySelector('.cur')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    if (campo.value.trimEnd() === this.codigo().trimEnd()) this.concluido.emit();
  }
}
