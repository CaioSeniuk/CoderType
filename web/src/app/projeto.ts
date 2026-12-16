import { Component, DestroyRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { comparar } from './comparar';
import { Digitacao } from './digitacao';
import { Arquivo, Etapa } from './modelos';
import { LicoesService } from './licoes.service';
import { ProgressoService } from './progresso.service';

@Component({
  selector: 'app-pagina-projeto',
  imports: [Digitacao, RouterLink],
  templateUrl: './projeto.html',
  host: { '(document:keydown)': 'tecla($event)' }
})
export class PaginaProjeto {
  protected licoes = inject(LicoesService);
  private progresso = inject(ProgressoService);
  private router = inject(Router);

  // Vêm da rota /projeto/:id/:stack/:etapa (withComponentInputBinding); sem stack/etapa abre a primeira
  id = input.required<string>();
  stackId = input('', { alias: 'stack' });
  numero = input('', { alias: 'etapa' });

  protected projeto = computed(() => this.licoes.projetos()?.find(p => p.id === this.id()));
  private t = computed(() => Math.max(0, this.projeto()?.stacks.findIndex(s => s.id === this.stackId()) ?? 0));
  protected stack = computed(() => this.projeto()?.stacks[this.t()]);
  protected s = computed(() => Math.min(Math.max(0, (+this.numero() || 1) - 1), (this.stack()?.steps.length ?? 1) - 1));
  protected etapa = computed(() => this.stack()?.steps[this.s()]);
  protected f = signal(0); // arquivo da etapa
  protected arquivo = computed(() => this.etapa()?.files[this.f()]);
  private chaveDe = (a: Arquivo) => this.progresso.chaveRascunho(this.id(), this.stack()?.id ?? '', this.etapa()?.title ?? '', a.path);
  protected chave = computed(() => { const a = this.arquivo(); return a ? this.chaveDe(a) : ''; });

  protected mensagem = signal('');
  protected pos = signal('1:1'); // linha:coluna do cursor, como na barra de status do Zed
  protected aba = signal<'etapa' | 'sintaxe' | 'erros'>('etapa');
  protected aberto = signal(true); // painel inferior: Ctrl+` recolhe/expande (recolhido, sobra a barra com os botões)
  protected altura = signal(Math.round(innerHeight * 0.36)); // altura do painel inferior, ajustável arrastando o divisor
  private arrasto: { y: number; altura: number } | null = null;

  private digitacao = viewChild(Digitacao);

  // Conferência do código: só vira "erro" depois de clicar em Próxima etapa, mas se atualiza enquanto o usuário corrige
  private feitos = signal<number[]>([]); // arquivos da etapa já digitados corretamente
  private verificar = signal(false);
  private diferencas = computed(() => {
    const d = this.digitacao(), a = this.arquivo();
    return d && a ? comparar(d.digitado(), a.code) : [{ linha: 0, dica: '' }];
  });
  protected erros = computed(() => (this.verificar() ? this.diferencas().filter(x => x.linha) : []));
  // Outros arquivos da etapa (o atual tem os erros listados) que ainda não foram concluídos
  protected faltam = computed(() => {
    if (!this.verificar()) return [];
    const arquivos = this.etapa()?.files ?? [];
    return arquivos.filter((_, i) => i !== this.f() && !this.feitos().includes(i)).map(a => this.nome(a.path));
  });
  protected mostrarErros = computed(() => this.erros().length > 0 || this.faltam().length > 0);
  protected abaAtiva = computed(() => (this.aba() === 'erros' && !this.mostrarErros() ? 'etapa' : this.aba()));

  // Link da próxima etapa; na última de uma stack segue para a primeira da seguinte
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
    // Zoom (Shift+Esc) é uma classe no body para esconder também o título e a árvore, que ficam fora deste componente
    inject(DestroyRef).onDestroy(() => document.body.classList.remove('zoom'));
    // Guarda onde o usuário está, para reabrir o projeto de onde parou
    effect(() => {
      const st = this.stack();
      if (st) untracked(() => this.progresso.lembrar(this.id(), st.id, this.s() + 1));
    });
    // Outra etapa na URL, outro projeto ou lições recém-carregadas: recomeça o estado da tela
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

  // code === 'Backquote' vale para teclados em que a crase não é tecla morta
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
    this.arrasto = { y: e.clientY, altura: this.altura() };
  }

  protected redimensionar(e: PointerEvent): void {
    if (!this.arrasto) return;
    const nova = this.arrasto.altura + this.arrasto.y - e.clientY;
    this.altura.set(Math.min(Math.max(nova, 80), innerHeight - 250));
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
      this.mensagem.set('Arquivo concluído.');
      return;
    }
    this.progresso.concluir(this.id(), this.stack()!.id, this.etapa()!.title);
    // Etapa concluída: o ✓ basta, os rascunhos dela não são mais necessários
    this.etapa()!.files.forEach(f => this.progresso.guardar(this.chaveDe(f), ''));
    this.mensagem.set('Etapa concluída!');
  }

  // Só avança se o código estiver correto; senão mostra a aba Erros. A árvore e as setas seguem livres.
  protected proxima(link: unknown[]): void {
    this.verificar.set(true);
    if (this.mostrarErros()) {
      this.mensagem.set('Há erros no código: veja a aba Erros.');
      this.abrir('erros');
      return;
    }
    this.router.navigate(link);
  }

  private recomecar(e?: Etapa): void {
    this.f.set(0);
    // Arquivos cujo rascunho já está completo contam como concluídos (esta lista só existia na memória)
    this.feitos.set(e?.files.flatMap((a, i) => (this.progresso.rascunho(this.chaveDe(a)).trimEnd() === a.code.trimEnd() ? [i] : [])) ?? []);
    this.verificar.set(false);
    this.mensagem.set('');
  }
}
