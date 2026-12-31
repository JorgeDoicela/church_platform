import { Routes } from '@angular/router';

export const PASTORAL_ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/pastoral-admin.page').then((m) => m.PastoralAdminPageComponent)
  }
];
