import { Routes } from '@angular/router';

export const DONATIONS_ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/donations-workspace.page').then((m) => m.DonationsWorkspacePageComponent)
  }
];
