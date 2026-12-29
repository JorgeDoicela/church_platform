import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    title: 'Iniciar Sesión',
    loadComponent: () => import('./pages/login.page').then((m) => m.LoginPageComponent)
  },
  {
    path: 'forgot-password',
    title: 'Recuperar Contraseña',
    loadComponent: () => import('./pages/forgot-password.page').then((m) => m.ForgotPasswordPageComponent)
  },
  {
    path: 'reset-password',
    title: 'Restablecer Contraseña',
    loadComponent: () => import('./pages/reset-password.page').then((m) => m.ResetPasswordPageComponent)
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' }
];
