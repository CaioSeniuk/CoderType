import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProgressService } from '../core/progress.service';
import { I18nService } from '../core/i18n.service';
import { Icon } from '../core/icon';
import { Project } from '../core/models';
import { TreeRow, montarArquivos } from './arquivos';

@Component({
  selector: 'app-file-tree',
  imports: [RouterLink, Icon],
  template: `
    <nav class="arvore" [attr.aria-label]="i18n.t('tree.label')">
      @for (l of visiveis(); track l.caminho) {
        @if (l.dir) {
          <button type="button" class="arq" [style.padding-left.px]="8 + l.nivel * 16" [title]="l.nome" [attr.aria-expanded]="aberta(l)" (click)="alternar(l)">
            <app-icon [name]="aberta(l) ? 'folderOpen' : 'folder'" /><span>{{ l.nome }}</span>
          </button>
        } @else {
          <a class="arq" [class.atual]="l.caminho === arquivo()" [class.futuro]="l.estado === 'futuro' || !liberada(l)" [style.padding-left.px]="8 + l.nivel * 16"
             [class.fechada]="!liberada(l)" [routerLink]="liberada(l) ? l.link : null" [attr.aria-disabled]="!liberada(l) || null" [attr.aria-current]="l.caminho === arquivo() ? 'true' : null" (click)="l.estado === 'atual' && escolhido.emit(l.caminho)"
             [title]="l.nome + ' · ' + i18n.t(liberada(l) ? 'tree.openFile' : 'tree.locked')"><span>{{ l.nome }}</span></a>
        }
      }
    </nav>
  `
})
export class FileTree {
  protected readonly i18n = inject(I18nService);
  private readonly progresso = inject(ProgressService);
  projeto = input.required<Project>();
  stackId = input.required<string>();
  numero = input.required<number>();
  arquivo = input<string>(); // path of the file in the editor
  escolhido = output<string>();

  private arquivos = computed(() => montarArquivos(this.projeto(), this.stackId(), this.numero()));

  protected liberada(l: TreeRow): boolean {
    const [, , stack, n] = l.link!, st = this.projeto().stacks.find(s => s.id === stack)!;
    return this.progresso.etapaAberta(this.projeto().id, st, +n) === +n;
  }

  // folders toggled by hand, forgotten when the step changes
  private etapa = computed(() => [this.projeto().id, this.stackId(), this.numero()].join('/'));
  private invertidas = signal({ etapa: '', set: new Set<string>() });
  aberta(l: TreeRow): boolean {
    const i = this.invertidas();
    return l.temAtual !== (i.etapa === this.etapa() && i.set.has(l.caminho));
  }
  alternar(l: TreeRow): void {
    const i = this.invertidas(), set = new Set(i.etapa === this.etapa() ? i.set : []);
    if (!set.delete(l.caminho)) set.add(l.caminho);
    this.invertidas.set({ etapa: this.etapa(), set });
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
}
