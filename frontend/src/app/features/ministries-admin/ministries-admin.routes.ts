import { Routes } from '@angular/router';

export const MINISTRIES_ADMIN_ROUTES: Routes = [
  {
    path: '',
    title: 'Gestión de Ministerios',
    loadComponent: () =>
      import('./pages/ministries-workspace.page').then((m) => m.MinistriesWorkspacePageComponent)
  }
];
