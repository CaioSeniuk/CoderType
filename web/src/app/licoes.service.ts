import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { Projeto } from './modelos';
import { ProgressoService } from './progresso.service';

@Injectable({ providedIn: 'root' })
export class LicoesService {
  private readonly http = inject(HttpClient);
  private readonly progresso = inject(ProgressoService);

  erro = signal(false);
  projetos = signal<Projeto[] | undefined>(undefined);

  constructor() {
    this.http.get<Projeto[]>('/api/projects').pipe(tap(ps => this.receber(ps))).subscribe({ error: () => this.erro.set(true) });
  }

  // o servidor valida o .zip e responde com a lista atualizada, ou 400 com o motivo em texto
  importar(arquivo: File) {
    return this.http
      .post<Projeto[]>('/api/projects', arquivo, { headers: { 'Content-Type': 'application/octet-stream' } })
      .pipe(tap(ps => this.receber(ps)));
  }

  private receber(ps: Projeto[]) {
    ps.forEach(p => this.progresso.migrar(p));
    this.projetos.set(ps);
  }
}
