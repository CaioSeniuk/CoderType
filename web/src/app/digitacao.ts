import { Component, ElementRef, afterNextRender, inject, computed, effect, input, output, signal, untracked, viewChild } from '@angular/core';
import { ProgressoService } from './progresso.service';

// Editor livre: o que você digita aparece como digitou, sem validação. O que ainda falta escrever
// fica em cinza logo depois do texto digitado.
@Component({
  selector: 'app-digitacao',
  template: `<div class="editor-codigo" [style.--l]="linha()" (click)="clicar($event)"><div class="linha-atual"></div><div class="gutter" aria-hidden="true">@for (n of numeros(); track n) {<span [class.atual]="n - 1 === linha()">{{ n }}</span>}</div><pre class="codigo">@for (c of caracteres(); track $index) {<span [class]="classe($index)" [attr.data-i]="$index">{{ exibir(c, $index) }}</span>}@if (caret() >= texto().length) {<span class="cur"> </span>}</pre></div>
    <textarea #entrada aria-label="Digite o código aqui. Esc sai do campo." spellcheck="false" autocomplete="off" autocapitalize="off"
      (input)="atualizar()" (keydown)="tecla($event)" (keyup)="atualizar()" (paste)="$event.preventDefault()"></textarea>`
})
export class Digitacao {
  codigo = input.required<string>();
  // Identifica este arquivo no rascunho salvo (projeto, stack, etapa e caminho)
  chave = input.required<string>();
  // Emite quando o texto digitado fica igual ao código da etapa
  concluido = output<void>();
  // Posição do cursor como "linha:coluna"
  cursor = output<string>();

  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private progresso = inject(ProgressoService);
  private entrada = viewChild<ElementRef<HTMLTextAreaElement>>('entrada');
  readonly digitado = signal(''); // texto digitado; a página o lê para conferir
  protected caret = signal(0); // posição do cursor no texto digitado (livre: setas, clique, Home/End)

  // O que se vê: o texto digitado + o que falta do código. O que falta é alinhado por linha (como a conferência),
  // então um caractere a mais lá atrás não corta as linhas seguintes; só o fim da linha atual se ajusta.
  protected texto = computed(() => {
    const v = this.digitado(), alvo = this.codigo().split('\n'), linhas = v.split('\n');
    const k = linhas.length - 1, atual = linhas[k], T = alvo[k] ?? '';
    // Indentação a mais não pode comer o começo da linha: compara sem os espaços do início
    const resto = T.startsWith(atual) ? T.slice(atual.length)
      : T.trimStart().startsWith(atual.trimStart()) ? T.trimStart().slice(atual.trimStart().length)
      : T.slice(atual.length);
    return v + resto + (k < alvo.length - 1 ? '\n' + alvo.slice(k + 1).join('\n') : '');
  });
  protected caracteres = computed(() => this.texto().split(''));
  protected numeros = computed(() => Array.from({ length: this.texto().split('\n').length }, (_, i) => i + 1));
  // Linha (0-based) onde está o cursor; o editor destaca essa linha como a IDE
  protected linha = computed(() => this.digitado().slice(0, this.caret()).split('\n').length - 1);

  // Posições dos espaços de indentação onde desenhar as guias verticais (um nível = menor recuo do texto)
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
    // Arquivo novo (outro arquivo ou etapa): volta ao rascunho dele, ou começa do zero
    effect(() => {
      const chave = this.chave();
      this.codigo();
      untracked(() => this.definir(this.progresso.rascunho(chave)));
    });
    effect(() => {
      const linhas = this.digitado().slice(0, this.caret()).split('\n');
      this.cursor.emit(`${linhas.length}:${linhas.at(-1)!.length + 1}`);
    });
    // O campo só existe depois da primeira renderização: passa para ele o rascunho já carregado
    afterNextRender(() => this.definir(this.digitado()));
  }

  // Recomeça o arquivo do zero e apaga o rascunho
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
    // Rascunho que já está completo conta como arquivo concluído
    if (texto && texto.trimEnd() === this.codigo().trimEnd()) this.concluido.emit();
  }

  // Newline digitado vira espaço (para o cursor aparecer no fim da linha); o que falta mostra ↵
  exibir(c: string, i: number): string {
    return c === '\n' ? (i < this.digitado().length ? ' \n' : '↵\n') : c;
  }

  classe(i: number): string {
    const guia = this.guias().has(i) ? ' g' : '';
    return (i === this.caret() ? 'cur' : i < this.digitado().length ? 't' : '') + guia;
  }

  // Tab insere 4 espaços (o código usa 4) em vez de tirar o foco do campo
  tecla(e: KeyboardEvent): void {
    const campo = this.entrada()!.nativeElement;
    if (e.key === 'Tab') {
      e.preventDefault();
      campo.setRangeText('    ', campo.selectionStart, campo.selectionEnd, 'end');
      this.atualizar();
    } else if (e.key === 'Escape') campo.blur(); // sem isto o Tab (que insere espaços) prenderia o teclado no campo
    else setTimeout(() => this.atualizar()); // setas/Home/End movem o cursor depois do keydown
  }

  // Clicar num caractere leva o cursor até ele (no máximo até o fim do que já foi digitado)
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

  // Copia o texto e o cursor do campo para a tela; nada é corrigido nem bloqueado
  atualizar(): void {
    const campo = this.entrada()!.nativeElement;
    const mudou = campo.value !== this.digitado();
    this.digitado.set(campo.value);
    this.caret.set(campo.selectionStart);
    if (!mudou) return;
    this.progresso.guardar(this.chave(), campo.value);
    // Mantém o cursor à vista quando o editor rola
    queueMicrotask(() => this.host.nativeElement.querySelector('.cur')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    if (campo.value.trimEnd() === this.codigo().trimEnd()) this.concluido.emit();
  }
}
