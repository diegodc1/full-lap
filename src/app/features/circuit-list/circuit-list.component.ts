import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CircuitSummary } from '../../models/circuit.model';
import { CircuitService } from '../../services/circuit.service';
import { circuitMatches, circuitTitle } from '../../utils/circuit.utils';
import { SectionHeaderComponent } from '../../shared/ui/section-header/section-header.component';
import { SearchFieldComponent } from '../../shared/ui/search-field/search-field.component';
import { CircuitCardComponent } from '../components/circuit-card/circuit-card.component';
import { NearViewportDirective } from '../../shared/directives/near-viewport.directive';

type LoadState = 'loading' | 'ready' | 'error';

/** Cards drawn per part: building all of them at once blocked phones for hundreds of milliseconds. */
export const CIRCUITS_PER_PART = 12;

/** Only circuits with a page can be listed, in alphabetical order. */
export const listableCircuits = (circuits: CircuitSummary[]): CircuitSummary[] =>
  circuits
    .filter(c => c.slug?.trim())
    .sort((a, b) => circuitTitle(a).localeCompare(circuitTitle(b), 'pt-BR'));

@Component({
  selector: 'app-circuit-list',
  standalone: true,
  imports: [SectionHeaderComponent, SearchFieldComponent, CircuitCardComponent, NearViewportDirective],
  templateUrl: './circuit-list.component.html',
  styleUrl: './circuit-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CircuitListComponent implements OnInit {
  private readonly service = inject(CircuitService);
  private readonly destroyRef = inject(DestroyRef);

  readonly state = signal<LoadState>('loading');
  readonly query = signal('');
  private readonly circuits = signal<CircuitSummary[]>([]);
  readonly visible = computed(() => this.circuits().filter(c => circuitMatches(c, this.query())));
  readonly total = computed(() => this.circuits().length);

  /** Searching always covers the whole list; a new search starts again from the first part. */
  private readonly limit = linkedSignal({ source: this.visible, computation: () => CIRCUITS_PER_PART });
  readonly shown = computed(() => this.visible().slice(0, this.limit()));
  readonly hasMore = computed(() => this.shown().length < this.visible().length);

  ngOnInit(): void {
    this.load();
  }

  showMore(): void {
    this.limit.update(limit => limit + CIRCUITS_PER_PART);
  }

  load(): void {
    this.state.set('loading');
    this.service.getCircuitSummaries().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: circuits => {
        this.circuits.set(listableCircuits(circuits ?? []));
        this.state.set('ready');
      },
      error: () => this.state.set('error'),
    });
  }
}
