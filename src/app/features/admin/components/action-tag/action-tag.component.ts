import { Component, computed, input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { ProposalAction } from '../../models/import.model';
import { ACTION_LABELS } from '../../models/import-labels';

const SEVERITY = { NEW: 'success', CHANGED: 'warn', REMOVED: 'danger' } as const;

@Component({
  selector: 'app-action-tag',
  standalone: true,
  imports: [TagModule],
  template: `<p-tag [value]="label()" [severity]="severity()" />`,
})
export class ActionTagComponent {
  readonly action = input.required<ProposalAction>();
  readonly label = computed(() => ACTION_LABELS[this.action()]);
  readonly severity = computed(() => SEVERITY[this.action()]);
}
