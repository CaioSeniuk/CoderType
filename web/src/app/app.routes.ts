import { Routes } from '@angular/router';
import { Home } from './home';
import { PaginaProjeto } from './projeto';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'projeto/:id', component: PaginaProjeto },
  { path: 'projeto/:id/:stack/:etapa', component: PaginaProjeto },
  { path: '**', redirectTo: '' }
];
