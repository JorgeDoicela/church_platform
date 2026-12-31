import { Routes } from '@angular/router';

export const CARE_ROUTES: Routes = [
  {
    path: '',
    title: 'Ayuda y Cuidado Pastoral',
    loadComponent: () => import('./pages/care-hub.page').then((m) => m.CareHubPageComponent)
  },
  {
    path: ':slug',
    title: 'Guía de Ayuda Pastoral',
    loadComponent: () => import('./pages/care-guide-detail.page').then((m) => m.CareGuideDetailPageComponent)
  }
];
