import { Routes } from '@angular/router';
import { RaceComponent } from './features/race/race.component';
import { analyticsFreeGuard } from './core/services/analytics.service';
import { legacyCategoryLinkGuard } from './features/categories/legacy-category-link.guard';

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
    path: 'circuits',
    loadComponent: () =>
      import('./features/circuit-list/circuit-list.component').then(m => m.CircuitListComponent)
  },

  {
    path: 'circuits/:slug',
    loadComponent: () =>
      import('./features/circuit/circuit.component').then(m => m.CircuitComponent)
  },

  {
    path: 'calendar',
    loadComponent: () =>
      import('./features/calendar/calendar.component').then(m => m.CalendarComponent)
  },

  {
    path: 'categories',
    canActivate: [legacyCategoryLinkGuard],
    loadComponent: () =>
      import('./features/categories/category-list/category-list.component').then(m => m.CategoryListComponent)
  },

  {
    path: 'categories/:key',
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
