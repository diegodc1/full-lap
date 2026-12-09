import { Component, computed, input, linkedSignal } from '@angular/core';
import { Circuit } from '../../../../models/circuit.model';
import { categoryKey, categoryTabsOf, lapRecordsOf, recentWinnersOf } from '../../../../utils/circuit.utils';
import { CategoryTabsComponent, categoryTabId } from '../../../../shared/ui/category-tabs/category-tabs.component';
import { LapRecordComponent } from '../../../components/lap-record/lap-record.component';

/** Lap record and latest winners of one category at a time; the parent shows it only when some category has data. */
@Component({
  selector: 'app-circuit-results',
  standalone: true,
  imports: [CategoryTabsComponent, LapRecordComponent],
  templateUrl: './circuit-results.component.html',
  styleUrl: './circuit-results.component.scss',
})
export class CircuitResultsComponent {
  readonly circuit = input.required<Circuit>();

  readonly panelId = 'circuit-results-panel';
  readonly tabs = computed(() => categoryTabsOf(this.circuit()));
  readonly selected = linkedSignal(() => this.tabs()[0]?.key ?? '');
  readonly selectedTabId = computed(() =>
    categoryTabId(this.panelId, Math.max(0, this.tabs().findIndex(t => t.key === this.selected()))));

  readonly record = computed(() =>
    lapRecordsOf(this.circuit()).find(r => categoryKey(r.category) === this.selected()) ?? null);
  readonly winners = computed(() =>
    recentWinnersOf(this.circuit()).filter(w => categoryKey(w.category) === this.selected()));
}
