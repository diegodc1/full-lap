import { Component, Input } from '@angular/core';
import { Transmission } from '../../../../models/transmission.model';

@Component({
  selector: 'app-session-row',
  standalone: true,
  templateUrl: './session-row.component.html',
  styleUrl: './session-row.component.scss'
})
export class SessionRowComponent {
  @Input({ required: true }) name = '';
  @Input() time = '';
  @Input() transmissions: Transmission[] = [];
}
