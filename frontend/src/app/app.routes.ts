import { Routes } from '@angular/router';
import { authGuard, permissionGuard } from './core/rbac/permission.guard';
import { PERMISSIONS } from './core/rbac/permissions.constants';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadChildren: () => import('./features/landing/landing.routes').then((m) => m.LANDING_ROUTES)
  },
  {
    path: 'envivo',
    title: 'En Vivo',
    loadChildren: () => import('./features/live/live.routes').then((m) => m.LIVE_ROUTES)
  },
  {
    path: 'sermones',
    title: 'Sermones',
    loadChildren: () => import('./features/sermons/sermons.routes').then((m) => m.SERMONS_ROUTES)
  },
  {
    path: 'visitanos',
    title: 'Visítanos',
    loadChildren: () => import('./features/visit/visit.routes').then((m) => m.VISIT_ROUTES)
  },
  {
    path: 'conocenos',
    title: 'Conócenos',
    loadChildren: () => import('./features/about/about.routes').then((m) => m.ABOUT_ROUTES)
  },
  {
    path: 'ayuda',
    title: 'Ayuda',
    loadChildren: () => import('./features/care/care.routes').then((m) => m.CARE_ROUTES)
  },
  {
    path: 'donaciones',
    title: 'Donaciones',
    loadChildren: () => import('./features/donations/donations.routes').then((m) => m.DONATIONS_ROUTES)
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES)
  },
  {
    path: 'forbidden',
    title: 'Acceso Denegado',
    loadComponent: () => import('./features/forbidden/forbidden.page').then((m) => m.ForbiddenPageComponent)
  },
  {
    path: '',
    loadComponent: () => import('./core/layout/main-shell.component').then((m) => m.MainShellComponent),
    canActivate: [authGuard],
    children: [
      {
        path: 'communications',
        title: 'Comunicaciones',
        canActivate: [
          permissionGuard([
            PERMISSIONS.communications.projectsRead,
            PERMISSIONS.communications.tasksRead
          ])
        ],
        loadChildren: () =>
          import('./features/communications/communications.routes').then((m) => m.COMMUNICATIONS_ROUTES)
      },
      {
        path: 'broadcasting',
        title: 'Transmisiones',
        canActivate: [
          permissionGuard([
            PERMISSIONS.broadcasting.livesRead,
            PERMISSIONS.broadcasting.livesManage,
            PERMISSIONS.broadcasting.analyticsRead
          ])
        ],
        loadChildren: () =>
          import('./features/broadcasting/broadcasting.routes').then((m) => m.BROADCASTING_ROUTES)
      },
      {
        path: 'sermons',
        title: 'Gestión de Sermones',
        canActivate: [
          permissionGuard([
            PERMISSIONS.sermons.catalogRead,
            PERMISSIONS.sermons.catalogManage
          ])
        ],
        loadChildren: () =>
          import('./features/sermons-admin/sermons-admin.routes').then((m) => m.SERMONS_ADMIN_ROUTES)
      },
      {
        path: 'schedules',
        title: 'Horarios',
        canActivate: [
          permissionGuard([
            PERMISSIONS.schedules.catalogRead,
            PERMISSIONS.schedules.catalogManage
          ])
        ],
        loadChildren: () =>
          import('./features/schedules-admin/schedules-admin.routes').then((m) => m.SCHEDULES_ADMIN_ROUTES)
      },
      {
        path: 'events',
        canActivate: [
          permissionGuard([
            PERMISSIONS.events.catalogRead,
            PERMISSIONS.events.catalogManage
          ])
        ],
        loadChildren: () =>
          import('./features/events-admin/events-admin.routes').then((m) => m.EVENTS_ADMIN_ROUTES)
      },
      {
        path: 'ministries',
        title: 'Gestión de Ministerios',
        canActivate: [
          permissionGuard([
            PERMISSIONS.ministries.catalogRead,
            PERMISSIONS.ministries.catalogManage
          ])
        ],
        loadChildren: () =>
          import('./features/ministries-admin/ministries-admin.routes').then(
            (m) => m.MINISTRIES_ADMIN_ROUTES
          )
      },
      {
        path: 'pastoral-care',
        title: 'Cuidado Pastoral',
        canActivate: [
          permissionGuard([
            PERMISSIONS.pastoral.guidesRead,
            PERMISSIONS.pastoral.guidesManage,
            PERMISSIONS.pastoral.requestsRead,
            PERMISSIONS.pastoral.requestsManage
          ])
        ],
        loadChildren: () =>
          import('./features/pastoral-admin/pastoral-admin.routes').then(
            (m) => m.PASTORAL_ADMIN_ROUTES
          )
      },
      {
        path: 'donations',
        title: 'Gestión de Donaciones',
        canActivate: [
          permissionGuard([
            PERMISSIONS.donations.catalogRead,
            PERMISSIONS.donations.catalogManage
          ])
        ],
        loadChildren: () =>
          import('./features/donations-admin/donations-admin.routes').then((m) => m.DONATIONS_ADMIN_ROUTES)
      },
      {
        path: 'security',
        title: 'Seguridad',
        loadChildren: () =>
          import('./features/security/security.routes').then((m) => m.SECURITY_ROUTES)
      }
    ]
  },
  { path: '**', redirectTo: '' }
];
