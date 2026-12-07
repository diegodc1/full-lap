import { Component, input } from '@angular/core';

/** Title of an admin page, its one-line purpose and room for its main action. */
@Component({
  selector: 'app-page-header',
  standalone: true,
  template: `
    <header class="head">
      <div class="text">
        <span class="eyebrow">{{ eyebrow() }}</span>
        <h1>{{ title() }}</h1>
        @if (text()) {
          <p>{{ text() }}</p>
        }
      </div>
      <div class="actions"><ng-content /></div>
    </header>
  `,
  styles: `
    @use 'admin' as fl;
    .head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1rem 2rem; padding: 1.5rem; border-radius: fl.$radius-lg;
      background: radial-gradient(120% 140% at 100% 0%, fl.fade(fl.$accent, 22%), transparent 60%), fl.$card; @include fl.edge; }
    .eyebrow { @include fl.label; color: fl.$accent; }
    h1 { margin: 0.3rem 0; font-size: clamp(1.5rem, 3vw, 2rem); font-weight: 900; color: fl.$text; }
    p { margin: 0; max-width: 38rem; color: fl.$text-soft; }
    .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    .actions:empty { display: none; }
  `,
})
export class PageHeaderComponent {
  readonly eyebrow = input('Full Lap · Admin');
  readonly title = input.required<string>();
  readonly text = input('');
}
