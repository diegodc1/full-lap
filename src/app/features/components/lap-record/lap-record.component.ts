import { Component, computed, input } from '@angular/core';
import { LapRecord } from '../../../models/circuit.model';

@Component({
  selector: 'app-lap-record',
  standalone: true,
  host: { '[class.inline]': 'inline()' },
  template: `
    <span class="label">Recorde da volta</span>
    <strong class="time">{{ record().time }}</strong>
    @if (detail()) {
      <span class="detail">{{ detail() }}</span>
    }
    @if (record().sourceUrl; as url) {
      <a class="source" [href]="url" target="_blank" rel="noopener noreferrer">
        Fonte<span class="material-symbols-rounded" aria-hidden="true">open_in_new</span>
      </a>
    }
  `,
  styleUrl: './lap-record.component.scss',
})
export class LapRecordComponent {
  readonly record = input.required<LapRecord>();
  /** Off when tabs already say which category this is. */
  readonly showCategory = input(true);
  /** Without the box, the time and the detail on one line, as a row of a spec sheet. */
  readonly inline = input(false);

  readonly detail = computed(() => {
    const { driver, year, category } = this.record();
    return [driver, year, this.showCategory() ? category : null].filter(part => part != null && part !== '').join(' · ');
  });
}
