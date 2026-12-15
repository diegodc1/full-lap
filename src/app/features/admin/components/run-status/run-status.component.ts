import { Component, computed, input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import {
  brasiliaTime, LastRun, runDuration, STATUS_LABELS, STATUS_SEVERITY, TRIGGER_LABELS,
} from '../../models/automation.model';

/** The last run of an automation, and a "Rodando agora" mark while one is going. `detailed` adds trigger, duration and summary. */
@Component({
  selector: 'app-run-status',
  standalone: true,
  imports: [TagModule],
  templateUrl: './run-status.component.html',
  styleUrl: './run-status.component.scss',
})
export class RunStatusComponent {
  readonly lastRun = input<LastRun | null | undefined>(null);
  readonly running = input(false);
  readonly detailed = input(false);

  /** While running, the API's lastRun may be the current run itself, which has no result yet. */
  readonly finished = computed(() => {
    const last = this.lastRun();
    return last && !(this.running() && !last.finishedAt) ? last : null;
  });
  readonly statusLabel = computed(() => {
    const status = this.finished()?.status;
    return status ? STATUS_LABELS[status] ?? status : '';
  });
  readonly severity = computed(() => STATUS_SEVERITY[this.finished()?.status ?? 'NOTHING_TO_DO'] ?? 'secondary');
  readonly when = computed(() => brasiliaTime(this.finished()?.startedAt));
  readonly details = computed(() => {
    const last = this.finished();
    if (!last) return '';
    const trigger = last.trigger ? TRIGGER_LABELS[last.trigger] ?? last.trigger : '';
    return [trigger, runDuration(last.startedAt, last.finishedAt)].filter(Boolean).join(' · ');
  });
}
