import { Routes } from '@angular/router';

export const CARE_ROUTES: Routes = [
  {
    path: '',
    title: 'Ayuda y Esperanza',
    loadComponent: () => import('./pages/care-hub.page').then((m) => m.CareHubPageComponent)
  },
  {
    path: ':slug',
    title: 'Ayuda y Esperanza',
    loadComponent: () => import('./pages/care-guide-detail.page').then((m) => m.CareGuideDetailPageComponent)
  }
];
