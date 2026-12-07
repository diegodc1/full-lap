import { Routes } from '@angular/router';
import { RaceComponent } from './features/race/race.component';
import { analyticsFreeGuard } from './core/services/analytics.service';

export const routes: Routes = [
    {
    path: '',
    loadComponent: () =>
      import('./features/home/home.component').then(m => m.HomeComponent)
  },

  {
    path: 'race/:slug',
    loadComponent: () =>
      import('./features/race/race.component').then(m => m.RaceComponent)
  },

  // {
  //   path: 'race/:id/:slug',
  //   loadComponent: () =>
  //     import('./features/race/race.component').then(m => m.RaceComponent)
  // },

  {
    path: 'calendar',
    loadComponent: () =>
      import('./features/calendar/calendar.component').then(m => m.CalendarComponent)
  },

  {
    path: 'categories',
    loadComponent: () =>
      import('./features/categories/categories.component').then(m => m.CategoriesComponent)
  },

  {
    path: 'all-races',
    loadComponent: () =>
      import('./features/all-races/all-races.component').then(m => m.AllRacesComponent)
  },

  {
    path: 'admin',
    canActivate: [analyticsFreeGuard],
    loadChildren: () =>
      import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES)
  }
];
