import { Injectable, signal } from '@angular/core';
import { Project, Stack } from './models';
import { Localized, titleKey } from './i18n';
import { openStep, stepNumber } from './etapas';
import { lastPosition, lembrarPorUltimo, recentes } from './recentes';

const chave = (projeto: string, stack: string, titulo: Localized) => [projeto, stack, titleKey(titulo)].join('|');

function lerObjeto(nome: string): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(nome) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

/** False when the browser refuses to save (storage full or blocked): the value lasts this session only. */
function gravar(nome: string, valor: string): boolean {
  try {
    localStorage.setItem(nome, valor);
    return true;
  } catch {
    return false;
  }
}

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly feitas = signal<Record<string, unknown>>(lerObjeto('done'));
  private readonly ultimas = signal<Record<string, string>>(lerObjeto('ultima'));
  private comRascunho = signal<Set<string>>(this.lerChavesDeRascunho());

  readonly salvo = signal(true); // whether the learner's last change is in the browser's storage

  concluida(projeto: string, stack: string, titulo: Localized): boolean {
    return !!this.feitas()[chave(projeto, stack, titulo)];
  }

  /** Returns whether it was saved: until then, the drafts are the only copy of the learner's work. */
  concluir(projeto: string, stack: string, titulo: Localized): boolean {
    this.feitas.update(m => ({ ...m, ...lerObjeto('done'), [chave(projeto, stack, titulo)]: true })); // other tabs save too
    this.salvo.set(gravar('done', JSON.stringify(this.feitas())));
    return this.salvo();
  }

  feitasDa(projeto: string, stack: Stack): number {
    return stack.steps.filter(e => this.concluida(projeto, stack.id, e.title)).length;
  }

  migrar(p: Project): void {
    const m = { ...this.feitas() };
    let mudou = false;
    for (const st of p.stacks) {
      st.steps.forEach((e, i) => {
        const antiga = p.id + '-' + st.id + '-' + i;
        if (!m[antiga]) return;
        m[chave(p.id, st.id, e.title)] = true;
        delete m[antiga];
        mudou = true;
      });
    }
    if (mudou) {
      this.feitas.set(m);
      gravar('done', JSON.stringify(m));
    }
  }

  ondeParou(p: Project): { stack: Stack; etapa: number } | null {
    const [id, n] = lastPosition(this.ultimas(), p.id);
    const stack = p.stacks.find(s => s.id === id);
    return stack && n >= 1 && n <= stack.steps.length ? { stack, etapa: this.etapaAberta(p.id, stack, stepNumber(String(n), stack.steps.length)) } : null;
  }

  /** Step n if the learner may open it, else the first unfinished step of the track. */
  etapaAberta(projeto: string, stack: Stack, n: number): number {
    const titulo = (i: number) => stack.steps[i - 1].title;
    return openStep(n, i => this.concluida(projeto, stack.id, titulo(i)), i => this.temRascunho(projeto, stack.id, titulo(i)));
  }

  /** The project opened last, if it is still in the list. */
  maisRecente(ps: Project[]): Project | undefined {
    return recentes(this.ultimas()).map(id => ps.find(p => p.id === id)).find(p => p && this.ondeParou(p));
  }

  andamento(p: Project): { feitas: number; total: number } {
    return {
      feitas: p.stacks.reduce((n, st) => n + this.feitasDa(p.id, st), 0),
      total: p.stacks.reduce((n, st) => n + st.steps.length, 0)
    };
  }

  retomar(p: Project): (string | number)[] {
    const o = this.ondeParou(p);
    return ['/projeto', p.id, o?.stack.id ?? p.stacks[0].id, o?.etapa ?? 1];
  }

  lembrar(projeto: string, stack: string, etapa: number): void {
    this.ultimas.update(m => lembrarPorUltimo({ ...m, ...lerObjeto('ultima') }, projeto, stack + '/' + etapa));
    gravar('ultima', JSON.stringify(this.ultimas()));
  }

  chaveRascunho(projeto: string, stack: string, titulo: Localized, caminho: string): string {
    return chave(projeto, stack, titulo) + '|' + caminho;
  }

  rascunho(arquivo: string): string {
    try {
      return localStorage.getItem('rascunho:' + arquivo) ?? '';
    } catch {
      return '';
    }
  }

  guardar(arquivo: string, texto: string): void {
    if (texto) this.salvo.set(gravar('rascunho:' + arquivo, texto));
    else try { localStorage.removeItem('rascunho:' + arquivo); } catch { /* storage blocked: there is no draft to remove */ }
    const tem = this.comRascunho().has(arquivo);
    if (!!texto !== tem) {
      this.comRascunho.update(s => {
        const novo = new Set(s);
        if (texto) novo.add(arquivo); else novo.delete(arquivo);
        return novo;
      });
    }
  }

  temRascunho(projeto: string, stack: string, titulo: Localized): boolean {
    const prefixo = this.chaveRascunho(projeto, stack, titulo, '');
    for (const k of this.comRascunho()) if (k.startsWith(prefixo)) return true;
    return false;
  }

  private lerChavesDeRascunho(): Set<string> {
    try {
      return new Set(Object.keys(localStorage).filter(k => k.startsWith('rascunho:')).map(k => k.slice(9)));
    } catch {
      return new Set();
    }
  }
}
