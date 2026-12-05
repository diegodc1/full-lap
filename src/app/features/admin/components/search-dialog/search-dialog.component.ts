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
import { AdminImportService } from '../../services/admin-import.service';

/** Picks the categories to search, runs the search and shows how it went. */
@Component({
  selector: 'app-search-dialog',
  standalone: true,
  imports: [FormsModule, ButtonModule, CheckboxModule, DialogModule, ProgressSpinnerModule, TagModule],
  templateUrl: './search-dialog.component.html',
  styleUrl: './search-dialog.component.scss',
})
export class SearchDialogComponent {
  private readonly api = inject(AdminImportService);

  readonly visible = model(false);
  readonly finished = output<ImportRun>();

  readonly categories = signal<ImportCategory[]>([]);
  readonly loadingCategories = signal(false);
  readonly chosen = signal<Selection>(new Set());
  readonly running = signal(false);
  readonly result = signal<ImportRun | null>(null);
  readonly error = signal<string | null>(null);
  readonly label = categoryLabel;
  readonly allChosen = computed(() => this.categories().length > 0 && this.chosen().size === this.categories().length);
  readonly statusLabel = computed(() => RUN_STATUS_LABELS[this.result()?.status ?? 'RUNNING']);
  readonly failed = computed(() => this.result()?.status === 'FAILED');
  readonly resultText = computed(() => {
    const run = this.result();
    return run?.error ?? `${run?.proposalsCreated ?? 0} propostas novas para revisar.`;
  });

  open(): void {
    if (!this.running()) this.result.set(null);
    this.visible.set(true);
    if (this.categories().length === 0) this.loadCategories();
  }

  toggle(code: string): void {
    this.chosen.update(s => toggled(s, code));
  }

  toggleAll(): void {
    this.chosen.set(this.allChosen() ? new Set() : withAll(new Set(), this.categories().map(c => c.category)));
  }

  search(): void {
    this.error.set(null);
    this.result.set(null);
    this.running.set(true);
    this.api.run([...this.chosen()])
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
        next: list => this.categories.set(list),
        error: () => this.error.set('Não foi possível carregar as categorias. Feche e abra de novo.'),
      });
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
      return 'A busca não foi aceita para essas categorias.';
    case 409:
      return 'Já existe uma busca em andamento. Espere ela terminar.';
    default:
      return 'A busca falhou. Tente de novo.';
  }
}
