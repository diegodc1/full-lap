import { Component, input } from '@angular/core';
import { ImageCredit } from '../../../utils/circuit-image.utils';

/** "Foto: author · licence" under an image the licence asks us to credit. */
@Component({
  selector: 'app-image-credit',
  standalone: true,
  template: `
    {{ label() }}:
    @if (credit().authorUrl; as url) {
      <a [href]="url" target="_blank" rel="noopener">{{ credit().author }}</a>
    } @else {
      {{ credit().author }}
    }
    · {{ credit().license }}
  `,
  styles: `
    @use 'theme' as fl;
    :host { font-size: 0.75rem; color: fl.$muted; }
    a { color: fl.$accent; font-weight: 700; text-decoration: none; }
    a:hover { text-decoration: underline; }
    a:focus-visible { @include fl.focus-ring; }
  `,
})
export class ImageCreditComponent {
  readonly credit = input.required<ImageCredit>();
  readonly label = input.required<string>();
}
