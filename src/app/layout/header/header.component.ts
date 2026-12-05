import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  readonly links = [
    { path: '/', label: 'Página Inicial', icon: 'home' },
    { path: '/calendar', label: 'Calendário', icon: 'calendar_month' }
  ];
}
