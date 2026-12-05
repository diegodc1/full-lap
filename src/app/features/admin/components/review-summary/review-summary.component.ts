import { Component, input, output } from '@angular/core';
import { ProposalAction } from '../../models/import.model';
import { ACTION_ICONS } from '../../models/import-labels';
import { ReviewStats } from '../../models/review';

const FILTERS: { action: ProposalAction; label: string; tone: string }[] = [
  { action: 'NEW', label: 'Novos', tone: 'new' },
  { action: 'CHANGED', label: 'Alterados', tone: 'changed' },
  { action: 'REMOVED', label: 'Removidos', tone: 'removed' },
];

/** The review in numbers; the action tiles also filter the list. */
@Component({
  selector: 'app-review-summary',
  standalone: true,
  templateUrl: './review-summary.component.html',
  styleUrl: './review-summary.component.scss',
})
export class ReviewSummaryComponent {
  readonly stats = input.required<ReviewStats>();
  readonly action = input<ProposalAction | null>(null);
  readonly actionChange = output<ProposalAction | null>();

  readonly filters = FILTERS;
  readonly icons = ACTION_ICONS;

  toggle(action: ProposalAction): void {
    this.actionChange.emit(this.action() === action ? null : action);
  }

  progress(): number {
    const { total, approving, rejecting } = this.stats();
    return total ? Math.round(((approving + rejecting) / total) * 100) : 0;
  }
}
