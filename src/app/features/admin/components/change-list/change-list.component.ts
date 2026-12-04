import { Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { changeLines, unchangedCount } from '../../models/change-lines';
import { ProposalAction } from '../../models/import.model';
import { DiffRow } from '../../models/snapshot-diff';

const SESSION_TITLES: Record<ProposalAction, string> = {
  NEW: 'Programação',
  CHANGED: 'Sessões',
  REMOVED: 'Sessões que saem',
};

/** Fields, then the sessions as a timeline: old values struck, new ones beside them. */
@Component({
  selector: 'app-change-list',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './change-list.component.html',
  styleUrl: './change-list.component.scss',
})
export class ChangeListComponent {
  readonly rows = input.required<DiffRow[]>();
  readonly action = input.required<ProposalAction>();
  readonly all = input(false);

  readonly lines = computed(() => changeLines(this.rows(), this.action(), this.all()));
  readonly fields = computed(() => this.lines().filter(l => !l.session));
  readonly sessions = computed(() => this.lines().filter(l => l.session));
  readonly sessionTitle = computed(() => SESSION_TITLES[this.action()]);
  readonly unchanged = computed(() => (this.action() === 'CHANGED' && !this.all() ? unchangedCount(this.rows()) : 0));
}
