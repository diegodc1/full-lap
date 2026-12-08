import { Component, input } from '@angular/core';
import { Source } from '../../../utils/source.utils';

/** "Fonte: X" under data the site shows from someone else, linking to them. */
@Component({
  selector: 'app-source-credit',
  standalone: true,
  template: `
    @if (source(); as s) {
      <p class="credit">Fonte: <a [href]="s.url" target="_blank" rel="noopener">{{ s.name }}</a></p>
    }
  `,
  styles: `
    @use 'theme' as fl;
    .credit { margin: 0.75rem 0 0; font-size: 0.8rem; color: fl.$muted; }
    a { color: fl.$accent; font-weight: 700; text-decoration: none; }
    a:focus-visible { @include fl.focus-ring; }
    a:hover { text-decoration: underline; }
  `,
})
export class SourceCreditComponent {
  readonly source = input<Source | null>(null);
}
