import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./core/shell/components/app-shell/app-shell.component').then(
        m => m.AppShellComponent
      )
  },
  {
    path: ':moduleSlug/:formSlug',
    loadComponent: () =>
      import('./core/shell/components/app-shell/app-shell.component').then(
        m => m.AppShellComponent
      )
  },
  {
    path: '**',
    redirectTo: ''
  }
];
