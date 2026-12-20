import { Routes } from '@angular/router';
import { Home } from './home/home';
import { ProjectPage } from './project/project-page';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'projeto/:id', component: ProjectPage },
  { path: 'projeto/:id/:stackId/:numero', component: ProjectPage }, // nomes = inputs do componente
  { path: '**', redirectTo: '' }
];
