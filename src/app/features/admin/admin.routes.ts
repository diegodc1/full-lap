import { Routes } from '@angular/router';
import { authGuard, challengeGuard, guestGuard } from '../../core/auth/auth.guard';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'login',
    children: [
      {
        path: '',
        canActivate: [guestGuard],
        loadComponent: () => import('./login/admin-login.component').then(m => m.AdminLoginComponent),
      },
      {
        path: 'codigo',
        canActivate: [challengeGuard],
        loadComponent: () => import('./login/two-factor.component').then(m => m.TwoFactorComponent),
      },
      {
        path: 'configurar',
        canActivate: [challengeGuard],
        loadComponent: () => import('./login/two-factor-setup.component').then(m => m.TwoFactorSetupComponent),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    loadComponent: () => import('./shell/admin-shell.component').then(m => m.AdminShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'importacoes' },
      {
        path: 'importacoes',
        loadComponent: () => import('./dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent),
      },
      {
        path: 'classificacoes',
        loadComponent: () => import('./pages/standings/standings-page.component').then(m => m.StandingsPageComponent),
      },
      {
        path: 'propostas-circuitos',
        loadComponent: () =>
          import('./pages/circuit-proposals/circuit-proposals-page.component').then(m => m.CircuitProposalsPageComponent),
      },
      {
        path: 'fotos-circuitos',
        loadComponent: () =>
          import('./pages/circuit-photos/circuit-photos-page.component').then(m => m.CircuitPhotosPageComponent),
      },
      {
        path: 'propostas-transmissoes',
        loadComponent: () =>
          import('./pages/transmission-proposals/transmission-proposals-page.component').then(m => m.TransmissionProposalsPageComponent),
      },
      {
        path: 'regras-transmissoes',
        loadComponent: () =>
          import('./pages/transmission-rules/transmission-rules-page.component').then(m => m.TransmissionRulesPageComponent),
      },
      {
        path: 'categorias',
        loadComponent: () => import('./pages/categories/categories-page.component').then(m => m.CategoriesPageComponent),
      },
      {
        path: 'circuitos',
        loadComponent: () => import('./pages/circuits/circuits-page.component').then(m => m.CircuitsPageComponent),
      },
      {
        path: 'transmissoes',
        loadComponent: () =>
          import('./pages/transmissions/transmissions-page.component').then(m => m.TransmissionsPageComponent),
      },
      {
        path: 'temporadas',
        loadComponent: () => import('./pages/seasons/seasons-page.component').then(m => m.SeasonsPageComponent),
      },
      {
        path: 'eventos',
        loadComponent: () => import('./pages/events/events-page.component').then(m => m.EventsPageComponent),
      },
      {
        path: 'eventos/:id/sessoes',
        loadComponent: () =>
          import('./pages/events/event-sessions-page.component').then(m => m.EventSessionsPageComponent),
      },
      {
        path: 'automacoes',
        loadComponent: () => import('./pages/automations/automations-page.component').then(m => m.AutomationsPageComponent),
      },
      {
        path: 'noticias',
        loadComponent: () => import('./pages/news/news-page.component').then(m => m.NewsPageComponent),
      },
    ],
  },
];
