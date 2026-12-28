import { Routes } from '@angular/router';

export const DONATIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/donations.page').then((m) => m.DonationsPageComponent)
  }
];
