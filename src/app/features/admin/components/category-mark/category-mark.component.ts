import { Component, computed, input } from '@angular/core';
import { categoryMark } from '../../models/import-labels';

/** The category's short name on its colour, like the app's category chips. */
@Component({
  selector: 'app-category-mark',
  standalone: true,
  template: `<span class="mark" [style.--mark]="mark().color" aria-hidden="true">{{ mark().short }}</span>`,
  styles: `
    .mark { display: inline-grid; place-items: center; min-width: 2.75rem; height: 2.75rem; padding: 0 0.5rem; border-radius: 12px;
      background: color-mix(in srgb, var(--mark) 22%, transparent); box-shadow: inset 0 0 0 1.5px var(--mark);
      color: #F3F6FC; font-weight: 900; font-size: 0.85rem; letter-spacing: 0.04em; }
  `,
})
export class CategoryMarkComponent {
  readonly category = input.required<string>();
  readonly mark = computed(() => categoryMark(this.category()));
}
