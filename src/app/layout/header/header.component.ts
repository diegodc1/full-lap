import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  readonly theme = inject(ThemeService);
  readonly links = [
    { path: '/', label: 'Início', icon: 'home' },
    { path: '/calendar', label: 'Calendário', icon: 'calendar_month' },
    { path: '/categories', label: 'Categorias', icon: 'emoji_events' },
    { path: '/all-races', label: 'Corridas', icon: 'flag' },
    { path: '/circuits', label: 'Circuitos', icon: 'route' },
    { path: '/mapa', label: 'Mapa', icon: 'map' }
  ];
}
