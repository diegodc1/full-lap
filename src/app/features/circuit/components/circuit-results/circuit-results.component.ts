import { Component, computed, input, linkedSignal } from '@angular/core';
import { Circuit } from '../../../../models/circuit.model';
import { categoryTabsOf, resultsIn } from '../../../../utils/circuit.utils';
import { CategoryTabsComponent, categoryTabId } from '../../../../shared/ui/category-tabs/category-tabs.component';
import { LapRecordComponent } from '../../../components/lap-record/lap-record.component';
import { RecentWinnersComponent } from '../../../components/recent-winners/recent-winners.component';

/** Lap record and latest winners of one category at a time, with a short note when the circuit has none. */
@Component({
  selector: 'app-circuit-results',
  standalone: true,
  imports: [CategoryTabsComponent, LapRecordComponent, RecentWinnersComponent],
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

  private readonly selectedTab = computed(() => this.tabs().find(t => t.key === this.selected()));

  private readonly results = computed(() => {
    const tab = this.selectedTab();
    return tab ? resultsIn(this.circuit(), tab) : null;
  });
  readonly record = computed(() => this.results()?.record ?? null);
  readonly winners = computed(() => this.results()?.winners ?? []);
}
