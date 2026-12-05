import { Component, computed, inject, model, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TagModule } from 'primeng/tag';
import { Selection, toggled, withAll } from '../../dashboard/selection';
import { ImportCategory, ImportRun } from '../../models/import.model';
import { categoryLabel, RUN_STATUS_LABELS } from '../../models/import-labels';
import {
  categorySources,
  formatUnlockDate,
  IMPORT_SOURCES,
  isCategorySelectable,
  isGeminiLocked,
  parseRunNotes,
  seasonYears,
  sourceLabel,
} from '../../models/search-options';
import { AdminImportService } from '../../services/admin-import.service';
import { RunNotesComponent } from '../run-notes/run-notes.component';
import { RunWarningsComponent } from '../run-warnings/run-warnings.component';

/** Picks season year, sources and categories to search, then displays the run outcome, warnings and notes. */
@Component({
  selector: 'app-search-dialog',
  standalone: true,
  imports: [
    FormsModule, ButtonModule, CheckboxModule, DialogModule, ProgressSpinnerModule, TagModule,
    RunNotesComponent, RunWarningsComponent,
  ],
  templateUrl: './search-dialog.component.html',
  styleUrl: './search-dialog.component.scss',
})
export class SearchDialogComponent {
  private readonly api = inject(AdminImportService);

  readonly visible = model(false);
  readonly finished = output<ImportRun>();

  readonly years = seasonYears();
  readonly sourceOptions = IMPORT_SOURCES;
  readonly selectedYear = signal(new Date().getFullYear());
  readonly selectedSources = signal<Selection>(new Set(IMPORT_SOURCES.map(s => s.key)));

  readonly categories = signal<ImportCategory[]>([]);
  readonly loadingCategories = signal(false);
  readonly chosen = signal<Selection>(new Set());
  readonly running = signal(false);
  readonly result = signal<ImportRun | null>(null);
  readonly error = signal<string | null>(null);

  readonly label = categoryLabel;
  readonly sourceName = sourceLabel;
  readonly sourcesOf = categorySources;
  readonly geminiLocked = (category: ImportCategory) => isGeminiLocked(category);
  readonly unlockDate = (category: ImportCategory) =>
    category.ai?.availableAt ? formatUnlockDate(category.ai.availableAt) : '';
  readonly selectable = (category: ImportCategory) =>
    isCategorySelectable(category, this.selectedSources());

  readonly selectableCategories = computed(() =>
    this.categories().filter(c => isCategorySelectable(c, this.selectedSources())),
  );
  readonly allChosen = computed(() => {
    const eligible = this.selectableCategories();
    return eligible.length > 0 && eligible.every(c => this.chosen().has(c.category));
  });
  readonly statusLabel = computed(() => RUN_STATUS_LABELS[this.result()?.status ?? 'RUNNING']);
  readonly failed = computed(() => this.result()?.status === 'FAILED');
  readonly hasWarnings = computed(() => (this.result()?.warnings ?? []).some(w => Boolean(w?.message?.trim())));
  readonly hasNotes = computed(() => parseRunNotes(this.result()?.notes).length > 0);
  readonly resultText = computed(() => {
    const run = this.result();
    return run?.error ?? `${run?.proposalsCreated ?? 0} propostas novas para revisar.`;
  });

  open(): void {
    if (!this.running()) this.result.set(null);
    this.visible.set(true);
    this.loadCategories();
  }

  retryOptions(): void {
    this.result.set(null);
    this.loadCategories();
  }

  pickYear(year: number | string): void {
    const parsed = Number(year);
    if (Number.isInteger(parsed)) this.selectedYear.set(parsed);
  }

  toggleSource(sourceKey: string): void {
    this.selectedSources.update(s => toggled(s, sourceKey));
    this.pruneChosen();
  }

  toggle(code: string): void {
    const category = this.categories().find(c => c.category === code);
    if (!category || !this.selectable(category)) return;
    this.chosen.update(s => toggled(s, code));
  }

  toggleAll(): void {
    const eligible = this.selectableCategories().map(c => c.category);
    this.chosen.set(this.allChosen() ? new Set() : withAll(new Set(), eligible));
  }

  search(): void {
    this.error.set(null);
    this.result.set(null);
    this.running.set(true);
    this.api.run([...this.chosen()], this.selectedYear(), [...this.selectedSources()])
      .pipe(finalize(() => this.running.set(false)))
      .subscribe({
        next: run => this.done(run),
        error: (err: HttpErrorResponse) => this.error.set(runError(err.status)),
      });
  }

  private loadCategories(): void {
    this.error.set(null);
    this.loadingCategories.set(true);
    this.api.categories()
      .pipe(finalize(() => this.loadingCategories.set(false)))
      .subscribe({
        next: list => {
          this.categories.set(list);
          this.pruneChosen();
        },
        error: () => this.error.set('Não foi possível carregar as categorias. Feche e abra de novo.'),
      });
  }

  private pruneChosen(): void {
    const allowed = new Set(this.selectableCategories().map(c => c.category));
    this.chosen.update(s => new Set([...s].filter(code => allowed.has(code))));
  }

  private done(run: ImportRun): void {
    this.result.set(run);
    this.finished.emit(run);
  }
}

function runError(status: number): string {
  switch (status) {
    case 0:
      return 'Sem conexão com a API.';
    case 400:
      return 'A busca não foi aceita para essas opções.';
    case 409:
      return 'Já existe uma busca em andamento. Espere ela terminar.';
    default:
      return 'A busca falhou. Tente de novo.';
  }
}
