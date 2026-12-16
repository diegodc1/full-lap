import { Component, computed, input, signal } from '@angular/core';

/** Country flag from flagcdn; renders nothing for a missing or invalid code, or when the image fails. */
@Component({
  selector: 'app-country-flag',
  standalone: true,
  template: `
    @if (url(); as src) {
      @if (!failed()) {
        <img [src]="src" [attr.srcset]="srcset()" [attr.sizes]="width() + 'px'" [width]="width()" [height]="height()"
          alt="" loading="lazy" (error)="failed.set(true)" />
      }
    }
  `,
  styles: `
    :host { display: inline-flex; vertical-align: middle; }
    /* Flags have different proportions (Australia is 2:1): fit each one in the box without stretching. */
    img { border-radius: 3px; object-fit: contain; }
  `,
})
export class CountryFlagComponent {
  readonly code = input<string | null | undefined>(null);
  readonly width = input(24);
  readonly height = input(18);

  protected readonly failed = signal(false);
  private readonly validCode = computed(() => {
    const code = this.code()?.trim().toLowerCase();
    return code && /^[a-z]{2}$/.test(code) ? code : null;
  });
  protected readonly url = computed(() => flagUrl(this.validCode(), 40));
  /** Sharp on high density screens, where a 20px flag needs 60px of image. */
  protected readonly srcset = computed(() => {
    const code = this.validCode();
    return code ? SRCSET_WIDTHS.map(w => `${flagUrl(code, w)} ${w}w`).join(', ') : null;
  });
}

const SRCSET_WIDTHS = [40, 80, 160];

const flagUrl = (code: string | null, width: number) => (code ? `https://flagcdn.com/w${width}/${code}.png` : null);
