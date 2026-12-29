import { Routes } from '@angular/router';

export const EVENTS_ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/events-workspace.page').then((m) => m.EventsWorkspacePageComponent)
  }
];
