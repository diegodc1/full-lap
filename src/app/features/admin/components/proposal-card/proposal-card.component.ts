import { Component, computed, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { Decision, Proposal } from '../../models/import.model';
import { categoryLabel } from '../../models/import-labels';
import { eventName } from '../../models/decisions';
import { diffRows } from '../../models/snapshot-diff';
import { hasManySources, SourceChoice, sourcesOf } from '../../models/sources';
import { ActionTagComponent } from '../action-tag/action-tag.component';
import { SnapshotDiffComponent } from '../snapshot-diff/snapshot-diff.component';
import { SourceBadgeComponent } from '../source-badge/source-badge.component';
import { SourceCompareComponent } from '../source-compare/source-compare.component';

/** One proposal: what changes, and the pick to approve or reject it. A new event can be renamed. */
@Component({
  selector: 'app-proposal-card',
  standalone: true,
  imports: [
    FormsModule, ButtonModule, CheckboxModule, InputTextModule, ActionTagComponent, SnapshotDiffComponent,
    SourceBadgeComponent, SourceCompareComponent,
  ],
  templateUrl: './proposal-card.component.html',
  styleUrl: './proposal-card.component.scss',
})
export class ProposalCardComponent implements OnInit {
  readonly proposal = input.required<Proposal>();
  readonly selected = input(false);
  readonly decision = input<Decision | null>(null);
  readonly disabled = input(false);
  readonly choice = input<SourceChoice | null>(null);
  readonly choiceChange = output<SourceChoice>();
  readonly toggle = output<void>();
  readonly decide = output<Decision | null>();
  readonly rename = output<string | undefined>();

  readonly title = computed(() => eventName(this.proposal()));
  readonly subtitle = computed(() => `${categoryLabel(this.proposal().category)} · ${this.proposal().seasonYear}`);
  readonly rows = computed(() => diffRows(this.proposal().before, this.proposal().after));
  readonly sources = computed(() => sourcesOf(this.proposal()));
  readonly compare = computed(() => hasManySources(this.proposal()) && !!this.choice());
  readonly isNew = computed(() => this.proposal().action === 'NEW');
  readonly name = signal('');

  ngOnInit(): void {
    this.name.set(this.title());
  }

  pick(decision: Decision): void {
    this.decide.emit(this.decision() === decision ? null : decision);
  }

  onName(value: string): void {
    this.name.set(value);
    const name = value.trim();
    this.rename.emit(name && name !== this.title() ? name : undefined);
  }
}
