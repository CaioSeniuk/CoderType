import { Routes } from '@angular/router';
import { Vitrine } from './vitrine';

export const routes: Routes = [
  { path: '', component: Vitrine },
  {
    path: 'carrinho',
    loadComponent: () => import('./pagina-carrinho').then(m => m.PaginaCarrinho)
  },
  { path: '**', redirectTo: '' }
];
