import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, EMPTY, exhaustMap, filter, finalize, forkJoin, interval } from 'rxjs';
import { SkeletonModule } from 'primeng/skeleton';
import { AutomationGridComponent } from '../../components/automation-grid/automation-grid.component';
import { AutomationRunsComponent } from '../../components/automation-runs/automation-runs.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { AutomationJobInfo, CategoryAutomations } from '../../models/automation.model';
import { automationError } from '../../models/run-error';
import { AdminAutomationsService } from '../../services/admin-automations.service';

type Tab = 'runs' | 'categories';

export const RUNNING_REFRESH_MS = 10_000;

/** What the API does on its own schedule: each run, and which categories each automation covers. */
@Component({
  selector: 'app-automations-page',
  standalone: true,
  imports: [SkeletonModule, AutomationGridComponent, AutomationRunsComponent, EmptyStateComponent, PageHeaderComponent],
  templateUrl: './automations-page.component.html',
  styleUrl: './automations-page.component.scss',
})
export class AutomationsPageComponent implements OnInit {
  private readonly api = inject(AdminAutomationsService);
  private readonly runsList = viewChild(AutomationRunsComponent);

  readonly tab = signal<Tab>('runs');
  readonly jobs = signal<AutomationJobInfo[]>([]);
  readonly rows = signal<CategoryAutomations[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly categoryOptions = computed(() => this.rows().map(r => ({ value: r.category, label: r.categoryName })));
  readonly anyRunning = computed(() =>
    this.jobs().some(j => j.running) || this.rows().some(r => r.functions.some(f => f.running)));

  constructor() {
    interval(RUNNING_REFRESH_MS).pipe(
      filter(() => this.anyRunning()),
      exhaustMap(() => this.fetch().pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe(state => this.applyRefresh(state));
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.fetch()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ jobs, rows }) => {
          this.jobs.set(jobs);
          this.rows.set(rows);
        },
        error: (err: HttpErrorResponse) => this.error.set(automationError(err.status)),
      });
  }

  refresh(): void {
    this.load();
    this.runsList()?.load();
  }

  private fetch() {
    return forkJoin({ jobs: this.api.jobs(), rows: this.api.categories() });
  }

  /** Quiet refresh while something runs; once all is done the run list gets the new runs. */
  private applyRefresh({ jobs, rows }: { jobs: AutomationJobInfo[]; rows: CategoryAutomations[] }): void {
    this.jobs.set(jobs);
    this.rows.set(rows);
    if (!this.anyRunning()) this.runsList()?.load();
  }
}
