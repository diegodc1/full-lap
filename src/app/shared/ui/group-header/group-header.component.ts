import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-group-header',
  standalone: true,
  templateUrl: './group-header.component.html',
  styleUrl: './group-header.component.scss'
})
export class GroupHeaderComponent {
  @Input({ required: true }) heading = '';
  @Input() caption = '';
  @Input() badge = '';
}
