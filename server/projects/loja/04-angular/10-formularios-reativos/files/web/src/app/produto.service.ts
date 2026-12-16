import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './core/config';
import { NovoProduto } from './core/formularios';
import { Produto } from './core/produto';

@Injectable({ providedIn: 'root' })
export class ProdutoService {
  private http = inject(HttpClient);

  listar(): Observable<Produto[]> {
    return this.http.get<Produto[]>(API_URL + '/produtos');
  }

  criar(dados: NovoProduto): Observable<Produto> {
    return this.http.post<Produto>(API_URL + '/produtos', dados);
  }
}
