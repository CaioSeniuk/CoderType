import { Injectable, signal } from '@angular/core';
import { Projeto, Stack } from './modelos';

const chave = (projeto: string, stack: string, titulo: string) => [projeto, stack, titulo].join('|');

function lerObjeto(nome: string): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(nome) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

function gravar(nome: string, valor: unknown): void {
  try {
    localStorage.setItem(nome, JSON.stringify(valor));
  } catch { /* sem armazenamento: vale só nesta sessão */ }
}

@Injectable({ providedIn: 'root' })
export class ProgressoService {
  private readonly feitas = signal<Record<string, unknown>>(lerObjeto('done'));
  private readonly ultimas = signal<Record<string, string>>(lerObjeto('ultima'));
  private comRascunho = signal<Set<string>>(this.lerChavesDeRascunho());

  concluida(projeto: string, stack: string, titulo: string): boolean {
    return !!this.feitas()[chave(projeto, stack, titulo)];
  }

  concluir(projeto: string, stack: string, titulo: string): void {
    this.feitas.update(m => ({ ...m, [chave(projeto, stack, titulo)]: true }));
    gravar('done', this.feitas());
  }

  feitasDa(projeto: string, stack: Stack): number {
    return stack.steps.filter(e => this.concluida(projeto, stack.id, e.title)).length;
  }

  migrar(p: Projeto): void {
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
      gravar('done', m);
    }
  }

  ondeParou(p: Projeto): { stack: Stack; etapa: number } | null {
    const [id, n] = (this.ultimas()[p.id] ?? '').split('/');
    const stack = p.stacks.find(s => s.id === id);
    return stack && +n >= 1 && +n <= stack.steps.length ? { stack, etapa: +n } : null;
  }

  retomar(p: Projeto): (string | number)[] {
    const o = this.ondeParou(p);
    return ['/projeto', p.id, o?.stack.id ?? p.stacks[0].id, o?.etapa ?? 1];
  }

  lembrar(projeto: string, stack: string, etapa: number): void {
    this.ultimas.update(m => ({ ...m, [projeto]: stack + '/' + etapa }));
    gravar('ultima', this.ultimas());
  }

  chaveRascunho(projeto: string, stack: string, titulo: string, caminho: string): string {
    return [projeto, stack, titulo, caminho].join('|');
  }

  rascunho(arquivo: string): string {
    try {
      return localStorage.getItem('rascunho:' + arquivo) ?? '';
    } catch {
      return '';
    }
  }

  guardar(arquivo: string, texto: string): void {
    try {
      if (texto) localStorage.setItem('rascunho:' + arquivo, texto);
      else localStorage.removeItem('rascunho:' + arquivo);
    } catch { /* sem armazenamento: o rascunho vale só nesta sessão */ }
    const tem = this.comRascunho().has(arquivo);
    if (!!texto !== tem) {
      this.comRascunho.update(s => {
        const novo = new Set(s);
        if (texto) novo.add(arquivo); else novo.delete(arquivo);
        return novo;
      });
    }
  }

  temRascunho(projeto: string, stack: string, titulo: string): boolean {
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
