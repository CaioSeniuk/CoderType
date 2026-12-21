import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { LessonsService } from '../core/lessons.service';
import { ProgressService } from '../core/progress.service';
import { I18nService } from '../core/i18n.service';
import { Localized, titleKey } from '../core/i18n';
import { Project, Stack } from '../core/models';
import { TreeRow, montarArquivos } from './arquivos';

@Component({
  selector: 'app-file-tree',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="arvore" [attr.aria-label]="i18n.t('tree.label')">
      <div class="lista">
      <a routerLink="/" routerLinkActive="ativo" [routerLinkActiveOptions]="{ exact: true }">⌂ {{ i18n.t('app.home') }}</a>
      @if (visiveis().length) {
        <p class="secao">{{ i18n.t('tree.project', { name: i18n.pick(atual()?.name) }) }}</p>
        @for (l of visiveis(); track l.caminho) {
          @if (l.dir) {
            <button type="button" class="arq" [style.padding-left.px]="12 + l.nivel * 14" [attr.aria-expanded]="aberta(l)" (click)="alternar(l)">
              {{ aberta(l) ? '▾' : '▸' }} {{ l.nome }}
            </button>
          } @else {
            <a class="arq" [class.atual]="l.estado === 'atual'" [class.futuro]="l.estado === 'futuro'" [class.feito]="l.estado === 'feito'"
               [style.padding-left.px]="26 + l.nivel * 14" [routerLink]="l.link"
               [title]="i18n.t(l.estado === 'futuro' ? 'tree.futureFile' : 'tree.openFile')">
              <span class="ext" [attr.data-ext]="extensao(l.nome)">{{ rotulo[extensao(l.nome)] ?? '·' }}</span>{{ l.nome }}
            </a>
          }
        }
      }
      @if (atual(); as p) {
        <p class="secao">{{ i18n.t('tree.steps', { name: i18n.pick(p.name) }) }}</p>
        @for (a of areas(p); track $index) {
          <p class="area">{{ i18n.pick(a.nome) }}</p>
          @for (st of a.stacks; track st.id) {
            <details [open]="url().startsWith('/projeto/' + p.id + '/' + st.id + '/')">
              <summary>{{ i18n.pick(st.name) }} <small>{{ progresso.feitasDa(p.id, st) }}/{{ st.steps.length }}</small></summary>
              <div class="filhos">
                @for (e of st.steps; track $index; let i = $index) {
                  <a routerLinkActive="ativo" [routerLink]="['/projeto', p.id, st.id, i + 1]">
                    {{ progresso.concluida(p.id, st.id, e.title) ? '✓' : progresso.temRascunho(p.id, st.id, e.title) ? '✎' : '·' }} {{ i + 1 }}. {{ i18n.pick(e.title) }}
                  </a>
                }
              </div>
            </details>
          }
        }
      }
      </div>
      @if (atual(); as p) {
        <a class="baixar" [href]="download(p.id)" download [title]="i18n.t('tree.downloadTitle')">{{ i18n.t('tree.download') }}</a>
      }
    </nav>
  `
})
export class FileTree {
  readonly licoes = inject(LessonsService);
  readonly progresso = inject(ProgressService);
  readonly i18n = inject(I18nService);
  private router = inject(Router);
  url = toSignal(this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });

  private id = computed(() => this.url().match(/^\/projeto\/([^/?#]+)/)?.[1]);
  private rota = computed(() => this.url().match(/^\/projeto\/([^/?#]+)\/([^/?#]+)\/(\d+)/));
  atual = computed(() => this.licoes.projetos()?.find(p => p.id === this.id()));
  download = (id: string) => '/api/projects/' + encodeURIComponent(id) + '/download';
  private arquivos = computed(() => {
    const m = this.rota(), p = this.atual();
    return m && p ? montarArquivos(p, m[2], +m[3]) : [];
  });

  private invertidas = signal({ url: '', set: new Set<string>() });
  aberta(l: TreeRow): boolean {
    const i = this.invertidas();
    return l.temAtual !== (i.url === this.url() && i.set.has(l.caminho));
  }
  alternar(l: TreeRow): void {
    const i = this.invertidas(), set = new Set(i.url === this.url() ? i.set : []);
    if (!set.delete(l.caminho)) set.add(l.caminho);
    this.invertidas.set({ url: this.url(), set });
  }
  visiveis = computed(() => {
    const out: TreeRow[] = [];
    let corte = -1;
    for (const l of this.arquivos()) {
      if (corte >= 0 && l.nivel > corte) continue;
      corte = -1;
      out.push(l);
      if (l.dir && !this.aberta(l)) corte = l.nivel;
    }
    return out;
  });

  rotulo: Record<string, string> = { cs: 'C#', ts: 'TS', html: '<>', css: '#', json: '{}', csproj: '▣' };
  extensao = (nome: string) => nome.split('.').pop() ?? '';

  areas(p: Project) {
    const grupos: { nome: Localized; stacks: Stack[] }[] = [];
    for (const s of p.stacks) {
      const ultimo = grupos.at(-1);
      if (ultimo && titleKey(ultimo.nome) === titleKey(s.area)) ultimo.stacks.push(s);
      else grupos.push({ nome: s.area, stacks: [s] });
    }
    return grupos;
  }
}
