import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { Project } from './models';
import { ProgressService } from './progress.service';
import { I18nService } from './i18n.service';

@Injectable({ providedIn: 'root' })
export class LessonsService {
  private readonly http = inject(HttpClient);
  private readonly progresso = inject(ProgressService);
  private readonly i18n = inject(I18nService);

  erro = signal(false);
  projetos = signal<Project[] | undefined>(undefined);

  constructor() {
    this.http.get<Project[]>('/api/projects').pipe(tap(ps => this.receber(ps))).subscribe({ error: () => this.erro.set(true) });
  }

  // o servidor valida o .zip e responde com a lista atualizada, ou 400 com o motivo em texto
  importar(arquivo: File) {
    return this.http
      .post<Project[]>('/api/projects', arquivo, { headers: { 'Content-Type': 'application/octet-stream', 'Accept-Language': this.i18n.lang() } })
      .pipe(tap(ps => this.receber(ps)));
  }

  private receber(ps: Project[]) {
    ps.forEach(p => this.progresso.migrar(p));
    this.projetos.set(ps);
  }
}
