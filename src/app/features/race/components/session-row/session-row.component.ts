import { Component, Input, signal } from '@angular/core';
import { Transmission } from '../../../../models/transmission.model';
import { WatchLink, sessionLinks } from '../../../../utils/watch.utils';
import { formatTime } from '../../../../utils/date.utils';
import { popover } from '../../../../shared/ui/popover.animation';
import { CardWatchComponent } from '../card-watch/card-watch.component';

let nextId = 0;

@Component({
  selector: 'app-session-row',
  standalone: true,
  imports: [CardWatchComponent],
  templateUrl: './session-row.component.html',
  styleUrl: './session-row.component.scss',
  animations: [popover],
})
export class SessionRowComponent {
  @Input({ required: true }) name = '';
  @Input() datetime = '';
  @Input() set transmissions(value: Transmission[] | null | undefined) {
    this.links = sessionLinks(value);
  }

  links: WatchLink[] = [];
  readonly panelId = `session-watch-${nextId++}`;
  readonly open = signal(false);

  get time(): string {
    return this.datetime ? formatTime(this.datetime) : '';
  }

  get done(): boolean {
    return !!this.datetime && new Date(this.datetime).getTime() < Date.now();
  }

  toggle(): void {
    this.open.update(open => !open);
  }
}
