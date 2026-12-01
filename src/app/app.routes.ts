import { Routes } from '@angular/router';

const cargarShell = () =>
  import('./core/shell/components/app-shell/app-shell.component').then(m => m.AppShellComponent);

export const routes: Routes = [
  { path: '', loadComponent: cargarShell },
  // Ordenada por módulo, como appqas: /adm/procesos/impresion-manilla
  { path: ':moduleCode/:groupSlug/:formSlug', loadComponent: cargarShell },
  // Enlaces anteriores sin el módulo: /procesos/solicitudes
  { path: ':groupSlug/:formSlug', loadComponent: cargarShell },
  { path: '**', redirectTo: '' }
];
