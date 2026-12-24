import { Component, ElementRef, Injector, afterNextRender, inject, computed, effect, input, output, signal, untracked, viewChild } from '@angular/core';
import { aoFechar, aoQuebrar, blankLineLength } from './indentar';
import { resumo, wrongRange } from './comparar';
import { ProgressService } from '../core/progress.service';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-typing-editor',
  // one block per line, so a long line wraps under its own number
  template: `<div class="editor-codigo" (click)="clicar($event)">@for (l of linhas(); track $index; let n = $index) {<div class="linha" [class.atual]="n === linha()" [class.erro]="n + 1 === resumo().erro?.linha"><i aria-hidden="true">{{ n + 1 }}</i><code>@for (c of l.letras; track $index) {<span [class]="classe(l.inicio + $index)" [attr.data-i]="l.inicio + $index">{{ exibir(c, l.inicio + $index) }}</span>}@if ($last && caret() >= texto().length) {<span class="cur">{{ ' ' }}</span>}</code></div>}</div>
    <textarea #entrada wrap="off" [attr.aria-label]="i18n.t('editor.label')" spellcheck="false" autocomplete="off" autocapitalize="off"
      (input)="atualizar()" (keydown)="tecla($event)" (keyup)="atualizar()" (paste)="$event.preventDefault()" (drop)="$event.preventDefault()"></textarea>`
})
export class TypingEditor {
  codigo = input.required<string>();
  chave = input.required<string>();
  demo = input(''); // starting text of a sample: nothing is saved and the page keeps its focus
  concluido = output<void>();
  cursor = output<{ n: number; col: number }>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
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
  protected linhas = computed(() => {
    let inicio = 0;
    return this.texto().split('\n').map((l, k, todas) => {
      const linha = { inicio, letras: (k < todas.length - 1 ? l + '\n' : l).split('') };
      inicio += l.length + 1;
      return linha;
    });
  });
  protected linha = computed(() => this.digitado().slice(0, this.caret()).split('\n').length - 1);

  readonly resumo = computed(() => resumo(this.digitado(), this.codigo()));
  private errado = computed(() => wrongRange(this.digitado(), this.resumo().erro));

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
      const demo = this.demo();
      untracked(() => this.definir(demo || this.progresso.rascunho(chave)));
    });
    effect(() => {
      const linhas = this.digitado().slice(0, this.caret()).split('\n');
      this.cursor.emit({ n: linhas.length, col: linhas.at(-1)!.length + 1 });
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
      if (!this.demo()) campo.focus();
    }
    if (texto && texto.trimEnd() === this.codigo().trimEnd()) this.concluido.emit();
  }

  exibir(c: string, i: number): string {
    if (c !== '\n') return c;
    return i < this.digitado().length ? ' ' : '↵';
  }

  classe(i: number): string {
    const [de, ate] = this.errado();
    return (i < this.digitado().length ? 't' : '') + (i >= de && i < ate ? ' e' : '') + (this.guias().has(i) ? ' g' : '') + (i === this.caret() ? ' cur' : '');
  }

  tecla(e: KeyboardEvent): void {
    const campo = this.entrada()!.nativeElement;
    // only Makefiles keep real tabs (see the server's loader)
    const recuo = this.codigo().includes('\t') ? '\t' : '    ';
    if (e.key === 'Tab' && this.demo()) return; // the sample must not trap the keyboard on the home screen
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
    this.seguirCursor();
    if (!mudou) return;
    if (!this.demo()) this.progresso.guardar(this.chave(), campo.value);
    if (campo.value.trimEnd() === this.codigo().trimEnd()) this.concluido.emit();
  }

  // After the render: before it, .cur is still at the previous position. The hidden field goes along, because
  // browsers scroll to it while typing.
  private seguirCursor(): void {
    afterNextRender(() => {
      const cur = this.host.nativeElement.querySelector<HTMLElement>('.cur'), campo = this.entrada()?.nativeElement;
      if (!cur || !campo) return;
      const a = cur.getBoundingClientRect(), b = this.host.nativeElement.getBoundingClientRect();
      campo.style.translate = `${a.left - b.left}px ${a.top - b.top}px`;
      cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }, { injector: this.injector });
  }
}
