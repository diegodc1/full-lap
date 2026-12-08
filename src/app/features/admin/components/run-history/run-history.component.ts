import { Component, input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { ImportRun, RunStatus } from '../../models/import.model';
import { categoryLabel, RUN_STATUS_LABELS } from '../../models/import-labels';
import { RunNotesComponent } from '../run-notes/run-notes.component';
import { RunWarningsComponent } from '../run-warnings/run-warnings.component';

const SEVERITY: Record<RunStatus, 'info' | 'success' | 'danger'> = {
  RUNNING: 'info',
  SUCCESS: 'success',
  FAILED: 'danger',
};

const WHEN = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/** Latest calendar searches. */
@Component({
  selector: 'app-run-history',
  standalone: true,
  imports: [TagModule, RunNotesComponent, RunWarningsComponent],
  templateUrl: './run-history.component.html',
  styleUrl: './run-history.component.scss',
})
export class RunHistoryComponent {
  readonly runs = input.required<ImportRun[]>();

  readonly statusLabel = (s: RunStatus) => RUN_STATUS_LABELS[s] ?? s ?? '';
  readonly severity = (s: RunStatus) => SEVERITY[s] ?? 'info';
  readonly searched = (run: ImportRun) =>
    run.categories?.length ? run.categories.map(c => categoryLabel(c)).join(', ') : run.source;
  readonly when = (instant: string) => {
    const d = instant ? new Date(instant) : null;
    return d && !Number.isNaN(d.getTime()) ? WHEN.format(d) : '';
  };
}
