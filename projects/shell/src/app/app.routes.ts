import { Routes } from '@angular/router';
import { authGuard, requireRole } from './core/guards';
import { loadRemoteRoutes } from './core/remote-loader';

export const routes: Routes = [
  { path: 'login', title: 'Sign in', loadComponent: () => import('./pages/login-page').then((m) => m.LoginPage) },
  {
    path: '',
    pathMatch: 'full',
    title: 'Dashboard',
    canMatch: [authGuard],
    loadComponent: () => import('./pages/home-page').then((m) => m.HomePage),
  },
  {
    path: 'orders',
    canMatch: [authGuard, requireRole('admin', 'support')],
    loadChildren: () => loadRemoteRoutes('mfe-orders'),
  },
  {
    path: 'analytics',
    canMatch: [authGuard, requireRole('admin', 'analyst')],
    loadChildren: () => loadRemoteRoutes('mfe-analytics'),
  },
  { path: 'unavailable', title: 'Unavailable', loadComponent: () => import('./pages/status-page').then((m) => m.StatusPage), data: { kind: 'unavailable' } },
  { path: 'forbidden', title: 'Forbidden', loadComponent: () => import('./pages/status-page').then((m) => m.StatusPage), data: { kind: 'forbidden' } },
  { path: '**', title: 'Not found', loadComponent: () => import('./pages/status-page').then((m) => m.StatusPage), data: { kind: 'not-found' } },
];
