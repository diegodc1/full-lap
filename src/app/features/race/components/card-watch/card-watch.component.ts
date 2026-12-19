import { Component, Input } from '@angular/core';

const ICONS: Record<string, string> = { TV: 'tv', YOUTUBE: 'smart_display', INTERNET: 'captive_portal' };

@Component({
  selector: 'app-card-watch',
  standalone: true,
  templateUrl: './card-watch.component.html',
  styleUrl: './card-watch.component.scss'
})
export class CardWatchComponent {
  @Input({ required: true }) watchTitle = '';
  @Input({ required: true }) type = '';
  @Input({ required: true }) url = '';

  get icon(): string {
    return ICONS[this.type] ?? 'tv';
  }
}
