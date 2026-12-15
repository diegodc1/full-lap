import { Component, computed, DestroyRef, inject, model, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { catchError, concatMap, defer, EMPTY, finalize, from, tap } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { ProgressBarModule } from 'primeng/progressbar';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { Selection, toggled } from '../../dashboard/selection';
import {
  CategoryOption,
  CategoryRun,
  categoryOptions,
  isSelectable,
  mergeRuns,
  READER_STATUS_LABELS,
  rememberOptionLabels,
  runRequest,
  runWarnings,
  standingsYears,
  waitingRun,
} from '../../models/standings-search';
import { runError } from '../../models/run-error';
import { runSummary } from '../../models/standings-review';
import { StandingsRunResult } from '../../models/standings.model';
import { AdminStandingsService } from '../../services/admin-standings.service';
import { RunWarningsComponent } from '../run-warnings/run-warnings.component';

const RUN_ICONS: Record<CategoryRun['state'], string> = {
  waiting: 'pi pi-clock',
  running: 'pi pi-spin pi-spinner',
  done: 'pi pi-check-circle',
  failed: 'pi pi-times-circle',
};

/** Picks the categories and season whose standings to read, then reads them one at a time and shows each outcome. */
@Component({
  selector: 'app-standings-search-dialog',
  standalone: true,
  imports: [FormsModule, ButtonModule, CheckboxModule, DialogModule, ProgressBarModule, ProgressSpinnerModule, RunWarningsComponent],
  templateUrl: './standings-search-dialog.component.html',
  styleUrls: ['../search-picker.scss', './standings-search-dialog.component.scss'],
})
export class StandingsSearchDialogComponent {
  private readonly api = inject(AdminStandingsService);
  private readonly destroyRef = inject(DestroyRef);
  private touched = false;

  readonly visible = model(false);
  readonly finished = output<StandingsRunResult>();

  readonly years = standingsYears();
  readonly statusLabels = READER_STATUS_LABELS;
  readonly year = signal<number | null>(null);
  readonly options = signal<CategoryOption[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal(false);
  readonly chosen = signal<Selection>(new Set());
  readonly runs = signal<CategoryRun[]>([]);

  readonly selectable = computed(() => this.options().filter(isSelectable).map(o => o.category));
  readonly allChosen = computed(() => this.selectable().length > 0 && this.selectable().every(c => this.chosen().has(c)));
  readonly running = computed(() => this.runs().some(r => r.state === 'waiting' || r.state === 'running'));
  readonly finishedCount = computed(() => this.runs().filter(r => r.state === 'done' || r.state === 'failed').length);
  readonly percent = computed(() => (this.runs().length ? Math.round((100 * this.finishedCount()) / this.runs().length) : 0));
  readonly warnings = computed(() => runWarnings(this.runs()));

  open(): void {
    this.visible.set(true);
    if (this.runs().length === 0) this.loadOptions();
  }

  newSearch(): void {
    this.runs.set([]);
    this.loadOptions();
  }

  pickYear(value: number | null): void {
    this.year.set(value === null ? null : Number(value));
  }

  toggle(category: string): void {
    if (!this.selectable().includes(category)) return;
    this.touched = true;
    this.chosen.update(s => toggled(s, category));
  }

  toggleAll(): void {
    this.touched = true;
    this.chosen.set(this.allChosen() ? new Set() : new Set(this.selectable()));
  }

  start(): void {
    const picked = this.options().filter(o => this.chosen().has(o.category));
    if (picked.length === 0 || this.running()) return;
    const year = this.year();
    this.runs.set(picked.map(waitingRun));
    from(picked)
      .pipe(
        concatMap(o => this.readOne(o.category, year)),
        tap({ complete: () => this.finished.emit(mergeRuns(this.runs())) }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  icon(run: CategoryRun): string {
    return run.state === 'done' && run.result?.warnings?.length ? 'pi pi-exclamation-triangle' : RUN_ICONS[run.state];
  }

  detail(run: CategoryRun): string {
    if (run.state === 'waiting') return 'Na fila';
    if (run.state === 'running') return 'Lendo a fonte…';
    return run.error ?? (run.result ? runSummary(run.result) : '');
  }

  private readOne(category: string, year: number | null) {
    return defer(() => {
      this.patch(category, { state: 'running' });
      return this.api.run(runRequest([category], year));
    }).pipe(
      tap(result => this.patch(category, { state: 'done', result })),
      catchError((err: HttpErrorResponse) => {
        this.patch(category, { state: 'failed', error: runError(err.status) });
        return EMPTY;
      }),
    );
  }

  private patch(category: string, change: Partial<CategoryRun>): void {
    this.runs.update(list => list.map(r => (r.category === category ? { ...r, ...change } : r)));
  }

  private loadOptions(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.api.readers()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: readers => this.showOptions(categoryOptions(readers)),
        error: () => this.loadError.set(true),
      });
  }

  private showOptions(options: CategoryOption[]): void {
    rememberOptionLabels(options);
    this.options.set(options);
    const selectable = new Set(this.selectable());
    this.chosen.update(s => (this.touched ? new Set([...s].filter(c => selectable.has(c))) : selectable));
  }
}
