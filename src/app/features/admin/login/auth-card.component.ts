import { Component, input } from '@angular/core';

/** The card the login steps share: step label, title, a hint and the form. */
@Component({
  selector: 'app-auth-card',
  standalone: true,
  template: `
    <section class="card-auth">
      <div class="head">
        <span class="step">{{ step() }}</span>
        <h1>{{ title() }}</h1>
        @if (hint()) {
          <p>{{ hint() }}</p>
        }
      </div>
      <ng-content />
    </section>
  `,
  styleUrl: './auth-card.component.scss',
})
export class AuthCardComponent {
  readonly step = input('Área de admin');
  readonly title = input.required<string>();
  readonly hint = input('');
}
