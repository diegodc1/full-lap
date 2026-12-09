import { Component, computed, input, output, signal } from '@angular/core';
import { ActionTagComponent } from '../action-tag/action-tag.component';
import {
  approvedFields, changeRows, CircuitDecision, CircuitInfoField, CircuitProposal, CurrentImages, wikidataPage,
} from '../../models/circuit-info.model';

/** One circuit read from Wikidata: before and after per field, the fields to keep, and the pick to approve or reject. */
@Component({
  selector: 'app-circuit-proposal-card',
  standalone: true,
  imports: [ActionTagComponent],
  templateUrl: './circuit-proposal-card.component.html',
  styleUrls: ['../proposal-card/proposal-card.component.scss', './circuit-proposal-card.component.scss'],
})
export class CircuitProposalCardComponent {
  readonly proposal = input.required<CircuitProposal>();
  readonly circuit = input<CurrentImages | null>(null);
  readonly decision = input<CircuitDecision | null>(null);
  readonly disabled = input(false);
  readonly decide = output<CircuitDecision | null>();

  readonly rows = computed(() => changeRows(this.proposal().changes, this.circuit()));
  readonly wikidata = computed(() => wikidataPage(this.proposal().wikidataId));
  readonly kept = signal<ReadonlySet<CircuitInfoField> | null>(null);
  readonly keptFields = computed(() => this.kept() ?? new Set(this.rows().map(r => r.field)));
  readonly stamp = computed(() => stampOf(this.decision(), this.rows().length));
  readonly cardClass = computed(() => {
    const d = this.decision()?.decision;
    return `card changed${d === 'APPROVE' ? ' approve' : d === 'REJECT' ? ' reject' : ''}`;
  });

  toggle(field: CircuitInfoField): void {
    const next = new Set(this.keptFields());
    if (next.has(field)) next.delete(field);
    else next.add(field);
    this.kept.set(next);
  }

  approve(): void {
    this.decide.emit({ decision: 'APPROVE', fields: approvedFields(this.rows().map(r => r.field), this.keptFields()) });
  }

  reject(): void {
    this.decide.emit({ decision: 'REJECT', fields: null });
  }

  undo(): void {
    this.decide.emit(null);
  }
}

function stampOf(d: CircuitDecision | null, total: number): string | null {
  if (!d) return null;
  if (d.decision === 'REJECT') return 'Vai rejeitar';
  return d.fields ? `Vai aprovar ${d.fields.length} de ${total} campos` : 'Vai aprovar tudo';
}
