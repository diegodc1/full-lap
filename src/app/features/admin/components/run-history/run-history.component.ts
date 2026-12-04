import { Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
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

/** Latest import runs, with a button to run one now. */
@Component({
  selector: 'app-run-history',
  standalone: true,
  imports: [ButtonModule, TagModule],
  templateUrl: './run-history.component.html',
  styleUrl: './run-history.component.scss',
})
export class RunHistoryComponent {
  readonly runs = input.required<ImportRun[]>();
  readonly running = input(false);
  readonly runNow = output<void>();

  readonly statusLabel = (s: RunStatus) => RUN_STATUS_LABELS[s];
  readonly severity = (s: RunStatus) => SEVERITY[s];
  readonly when = (instant: string) => WHEN.format(new Date(instant));
}
