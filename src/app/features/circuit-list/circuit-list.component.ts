import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CircuitSummary } from '../../models/circuit.model';
import { CircuitService } from '../../services/circuit.service';
import { circuitMatches, circuitTitle } from '../../utils/circuit.utils';
import { SectionHeaderComponent } from '../../shared/ui/section-header/section-header.component';
import { SearchFieldComponent } from '../../shared/ui/search-field/search-field.component';
import { CircuitCardComponent } from '../components/circuit-card/circuit-card.component';

type LoadState = 'loading' | 'ready' | 'error';

/** Only circuits with a page can be listed, in alphabetical order. */
export const listableCircuits = (circuits: CircuitSummary[]): CircuitSummary[] =>
  circuits
    .filter(c => c.slug?.trim())
    .sort((a, b) => circuitTitle(a).localeCompare(circuitTitle(b), 'pt-BR'));

@Component({
  selector: 'app-circuit-list',
  standalone: true,
  imports: [SectionHeaderComponent, SearchFieldComponent, CircuitCardComponent],
  templateUrl: './circuit-list.component.html',
  styleUrl: './circuit-list.component.scss',
})
export class CircuitListComponent implements OnInit {
  private readonly service = inject(CircuitService);
  private readonly destroyRef = inject(DestroyRef);

  readonly state = signal<LoadState>('loading');
  readonly query = signal('');
  private readonly circuits = signal<CircuitSummary[]>([]);
  readonly visible = computed(() => this.circuits().filter(c => circuitMatches(c, this.query())));
  readonly total = computed(() => this.circuits().length);

  ngOnInit(): void {
    this.load();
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
