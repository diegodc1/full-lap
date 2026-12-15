import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { Option } from '../../models/admin-options';
import {
  AutomationJob, AutomationJobInfo, AutomationRun, brasiliaTime, Page, RunFilter, STATUS_LABELS, STATUS_SEVERITY, TRIGGER_LABELS,
} from '../../models/automation.model';
import { automationError } from '../../models/run-error';
import { AdminAutomationsService } from '../../services/admin-automations.service';

const FIRST_PAGE: RunFilter = { job: null, category: null, onlyErrors: false, page: 0 };

/** Every run of every automation, newest first, with its error when it failed. */
@Component({
  selector: 'app-automation-runs',
  standalone: true,
  imports: [FormsModule, CheckboxModule, DialogModule, SelectModule, SkeletonModule, TagModule, EmptyStateComponent],
  templateUrl: './automation-runs.component.html',
  styleUrl: './automation-runs.component.scss',
})
export class AutomationRunsComponent implements OnInit {
  private readonly api = inject(AdminAutomationsService);

  readonly jobs = input<AutomationJobInfo[]>([]);
  readonly categories = input<Option[]>([]);

  readonly filter = signal<RunFilter>(FIRST_PAGE);
  readonly page = signal<Page<AutomationRun> | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly opened = signal<AutomationRun | null>(null);

  readonly jobOptions = computed(() => this.jobs().map(j => ({ value: j.job, label: j.label })));
  readonly runs = computed(() => this.page()?.content ?? []);
  readonly totalPages = computed(() => Math.max(this.page()?.totalPages ?? 1, 1));

  readonly when = brasiliaTime;
  readonly statusLabel = (run: AutomationRun) => STATUS_LABELS[run.status] ?? run.status;
  readonly severity = (run: AutomationRun) => STATUS_SEVERITY[run.status] ?? 'secondary';
  readonly triggerLabel = (run: AutomationRun) => TRIGGER_LABELS[run.trigger] ?? run.trigger;
  readonly jobLabel = (job: AutomationJob) => this.jobs().find(j => j.job === job)?.label ?? job;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.runs(this.filter())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({ next: page => this.page.set(page), error: (err: HttpErrorResponse) => this.error.set(automationError(err.status)) });
  }

  refine(change: Partial<RunFilter>): void {
    this.filter.update(f => ({ ...f, ...change, page: 0 }));
    this.load();
  }

  goTo(page: number): void {
    this.filter.update(f => ({ ...f, page }));
    this.load();
  }

  open(run: AutomationRun): void {
    this.opened.set(run);
  }
}
