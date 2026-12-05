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
    { path: '/', label: 'Página Inicial', short: 'Início', icon: 'home' },
    { path: '/calendar', label: 'Calendário', short: 'Calendário', icon: 'calendar_month' }
  ];
}
