import { Component, computed, input, output } from '@angular/core';
import { Proposal } from '../../models/import.model';
import { diffRows } from '../../models/snapshot-diff';
import { chosenFor, compareRows, preview, SourceChoice, sourcesOf, wholeSource, withField } from '../../models/sources';
import { ChangeListComponent } from '../change-list/change-list.component';
import { SourceBadgeComponent } from '../source-badge/source-badge.component';

/** Pick a whole source, or the value of each field the sources disagree on, and see the result. */
@Component({
  selector: 'app-source-compare',
  standalone: true,
  imports: [ChangeListComponent, SourceBadgeComponent],
  templateUrl: './source-compare.component.html',
  styleUrl: './source-compare.component.scss',
})
export class SourceCompareComponent {
  readonly proposal = input.required<Proposal>();
  readonly choice = input.required<SourceChoice>();
  readonly disabled = input(false);
  readonly choiceChange = output<SourceChoice>();

  readonly sources = computed(() => sourcesOf(this.proposal()));
  readonly rows = computed(() => compareRows(this.proposal()));
  readonly differ = computed(() => this.rows().filter(r => r.status !== 'AGREE'));
  readonly agree = computed(() => this.rows().filter(r => r.status === 'AGREE'));
  readonly agreeLabels = computed(() => this.agree().map(r => r.label).join(', '));
  readonly previewRows = computed(() => diffRows(this.proposal().before, preview(this.proposal(), this.choice())));

  chosen(field: string): string {
    return chosenFor(this.choice(), field);
  }

  isWhole(key: string): boolean {
    return this.choice().base === key && Object.keys(this.choice().fields).length === 0;
  }

  useWhole(key: string): void {
    this.choiceChange.emit(wholeSource(key));
  }

  pick(field: string, key: string): void {
    this.choiceChange.emit(withField(this.choice(), field, key));
  }
}
