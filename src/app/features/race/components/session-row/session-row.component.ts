import { Component, Input } from '@angular/core';
import { Transmission } from '../../../../models/transmission.model';
import { watchLink } from '../../../../utils/watch.utils';
import { formatTime } from '../../../../utils/date.utils';

@Component({
  selector: 'app-session-row',
  standalone: true,
  templateUrl: './session-row.component.html',
  styleUrl: './session-row.component.scss'
})
export class SessionRowComponent {
  @Input({ required: true }) name = '';
  @Input() datetime = '';
  @Input() transmissions: Transmission[] = [];

  readonly link = watchLink;

  get time(): string {
    return this.datetime ? formatTime(this.datetime) : '';
  }

  get done(): boolean {
    return !!this.datetime && new Date(this.datetime).getTime() < Date.now();
  }
}
