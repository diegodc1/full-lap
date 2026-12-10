import { Component, computed, input, signal } from '@angular/core';

/** Country flag from flagcdn; renders nothing for a missing or invalid code, or when the image fails. */
@Component({
  selector: 'app-country-flag',
  standalone: true,
  template: `
    @if (url(); as src) {
      @if (!failed()) {
        <img [src]="src" [width]="width()" [height]="height()" alt="" loading="lazy" (error)="failed.set(true)" />
      }
    }
  `,
  styles: `
    :host { display: inline-flex; vertical-align: middle; }
    img { border-radius: 3px; }
  `,
})
export class CountryFlagComponent {
  readonly code = input<string | null | undefined>(null);
  readonly width = input(24);
  readonly height = input(18);

  protected readonly failed = signal(false);
  protected readonly url = computed(() => {
    const code = this.code()?.trim().toLowerCase();
    return code && /^[a-z]{2}$/.test(code) ? `https://flagcdn.com/w40/${code}.png` : null;
  });
}
