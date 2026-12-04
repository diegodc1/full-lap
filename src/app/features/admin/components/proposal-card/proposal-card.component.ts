import { Component, computed, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { Proposal } from '../../models/import.model';
import { categoryLabel } from '../../models/import-labels';
import { diffRows } from '../../models/snapshot-diff';
import { ActionTagComponent } from '../action-tag/action-tag.component';
import { SnapshotDiffComponent } from '../snapshot-diff/snapshot-diff.component';

/** One proposal: what changes, and buttons to approve or reject it. A new event can be renamed. */
@Component({
  selector: 'app-proposal-card',
  standalone: true,
  imports: [FormsModule, ButtonModule, CheckboxModule, InputTextModule, ActionTagComponent, SnapshotDiffComponent],
  templateUrl: './proposal-card.component.html',
  styleUrl: './proposal-card.component.scss',
})
export class ProposalCardComponent implements OnInit {
  readonly proposal = input.required<Proposal>();
  readonly selected = input(false);
  readonly busy = input(false);
  readonly toggle = output<void>();
  readonly approve = output<string | undefined>();
  readonly reject = output<void>();

  readonly title = computed(() => (this.proposal().after ?? this.proposal().before)?.name ?? '');
  readonly subtitle = computed(() => `${categoryLabel(this.proposal().category)} · ${this.proposal().seasonYear}`);
  readonly rows = computed(() => diffRows(this.proposal().before, this.proposal().after));
  readonly isNew = computed(() => this.proposal().action === 'NEW');
  readonly name = signal('');

  ngOnInit(): void {
    this.name.set(this.title());
  }

  onApprove(): void {
    const name = this.name().trim();
    this.approve.emit(this.isNew() && name && name !== this.title() ? name : undefined);
  }
}
