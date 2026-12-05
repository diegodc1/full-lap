import { Component, input } from '@angular/core';

/** A friendly message where a list would be, with room for an action. */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="empty" role="status">
      <span class="icon"><i [class]="icon()" aria-hidden="true"></i></span>
      <h3>{{ title() }}</h3>
      <p>{{ text() }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    @use 'admin' as fl;
    .empty { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; padding: 3rem 1.5rem; text-align: center; @include fl.card; }
    .icon { display: grid; place-items: center; width: 4.5rem; height: 4.5rem; border-radius: 50%; background: fl.fade(fl.$accent, 14%); color: fl.$accent; font-size: 2rem; }
    .icon i { font-size: 2rem; }
    h3 { margin: 0.5rem 0 0; font-size: 1.3rem; font-weight: 800; color: fl.$text; }
    p { margin: 0; max-width: 28rem; color: fl.$muted; }
  `,
})
export class EmptyStateComponent {
  readonly icon = input('pi pi-check-circle');
  readonly title = input.required<string>();
  readonly text = input('');
}
