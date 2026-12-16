import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { analyticsFreeGuard } from './core/services/analytics.service';
import { legacyCategoryLinkGuard } from './features/categories/legacy-category-link.guard';
import { HOME_PAGE, LIST_PAGES } from './core/services/seo-text';
import { prefetchRace } from './features/race/race.prefetch';
import { prefetchCircuit } from './features/circuit/circuit.prefetch';

export const routes: Routes = [
    {
    path: '',
    data: { seo: HOME_PAGE },
    // Eager: the home is the main entry page and its hero photo is the LCP; a lazy chunk added a round trip.
    component: HomeComponent
  },

  {
    path: 'race/:slug',
    resolve: { prefetch: prefetchRace },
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
    data: { seo: LIST_PAGES.circuits },
    loadComponent: () =>
      import('./features/circuit-list/circuit-list.component').then(m => m.CircuitListComponent)
  },

  {
    path: 'circuits/:slug',
    resolve: { prefetch: prefetchCircuit },
    loadComponent: () =>
      import('./features/circuit/circuit.component').then(m => m.CircuitComponent)
  },

  {
    path: 'calendar',
    data: { seo: LIST_PAGES.calendar },
    loadComponent: () =>
      import('./features/calendar/calendar.component').then(m => m.CalendarComponent)
  },

  {
    path: 'categories',
    data: { seo: LIST_PAGES.categories },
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
    data: { seo: LIST_PAGES['all-races'] },
    loadComponent: () =>
      import('./features/all-races/all-races.component').then(m => m.AllRacesComponent)
  },

  {
    path: 'mapa',
    data: { seo: LIST_PAGES.map },
    loadComponent: () =>
      import('./features/map/mapa.component').then(m => m.MapaComponent)
  },

  {
    path: 'admin',
    data: { seo: { title: 'Área administrativa | FullLap', description: 'Área restrita do FullLap.', robots: 'noindex, nofollow' } },
    canActivate: [analyticsFreeGuard],
    loadChildren: () =>
      import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES)
  }
];
