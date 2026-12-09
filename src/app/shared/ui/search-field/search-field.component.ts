import { Component, input, model } from '@angular/core';

@Component({
  selector: 'app-search-field',
  standalone: true,
  template: `
    <label class="search">
      <span class="material-symbols-rounded" aria-hidden="true">search</span>
      <input type="search" [placeholder]="label()" [attr.aria-label]="label()" [value]="value()"
        (input)="value.set($any($event.target).value)" autocomplete="off" />
    </label>
  `,
  styleUrl: './search-field.component.scss',
})
export class SearchFieldComponent {
  readonly value = model('');
  readonly label = input.required<string>();
}
