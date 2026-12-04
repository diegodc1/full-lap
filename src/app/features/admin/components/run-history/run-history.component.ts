import { Component, input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { ImportRun, RunStatus } from '../../models/import.model';
import { RUN_STATUS_LABELS } from '../../models/import-labels';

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
  imports: [TagModule],
  templateUrl: './run-history.component.html',
  styleUrl: './run-history.component.scss',
})
export class RunHistoryComponent {
  readonly runs = input.required<ImportRun[]>();

  readonly statusLabel = (s: RunStatus) => RUN_STATUS_LABELS[s];
  readonly severity = (s: RunStatus) => SEVERITY[s];
  readonly when = (instant: string) => WHEN.format(new Date(instant));
}
