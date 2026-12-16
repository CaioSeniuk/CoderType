import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, tap } from 'rxjs';
import { Projeto } from './modelos';
import { ProgressoService } from './progresso.service';

@Injectable({ providedIn: 'root' })
export class LicoesService {
  private http = inject(HttpClient);
  private progresso = inject(ProgressoService);

  // true se a API não respondeu: as telas explicam em vez de ficar em "Carregando..." para sempre
  erro = signal(false);

  // undefined enquanto a API não respondeu (ou se falhou)
  projetos = toSignal(
    this.http.get<Projeto[]>('/api/projects').pipe(
      tap(ps => ps.forEach(p => this.progresso.migrar(p))),
      catchError(() => {
        this.erro.set(true);
        return of(undefined);
      })
    )
  );
}
