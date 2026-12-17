import { Component, computed, inject, model, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { SearchFieldComponent } from '../../../../shared/ui/search-field/search-field.component';
import { Selection, toggled, withAll, without } from '../../dashboard/selection';
import { AdminCircuit } from '../../models/admin.model';
import { matchingCircuits } from '../../models/circuit-photo.model';
import { runError } from '../../models/run-error';
import { AdminApiService } from '../../services/admin-api.service';
import { AdminAutomationsService } from '../../services/admin-automations.service';

/** The admin picks which circuits the photo search covers; the search runs only from here, never on a schedule. */
@Component({
  selector: 'app-circuit-photo-search',
  standalone: true,
  imports: [FormsModule, ButtonModule, CheckboxModule, DialogModule, ProgressSpinnerModule, SearchFieldComponent],
  templateUrl: './circuit-photo-search.component.html',
  styleUrls: ['../search-picker.scss', './circuit-photo-search.component.scss'],
})
export class CircuitPhotoSearchComponent {
  private readonly admin = inject(AdminApiService);
  private readonly automations = inject(AdminAutomationsService);

  readonly visible = model(false);
  readonly started = output<void>();

  readonly circuits = signal<AdminCircuit[]>([]);
  readonly query = signal('');
  readonly chosen = signal<Selection>(new Set());
  readonly loading = signal(false);
  readonly starting = signal(false);
  readonly error = signal<string | null>(null);

  readonly shown = computed(() => matchingCircuits(this.circuits(), this.query()));
  readonly allShownChosen = computed(() => {
    const shown = this.shown();
    return shown.length > 0 && shown.every(c => this.chosen().has(c.id));
  });

  open(): void {
    this.visible.set(true);
    this.error.set(null);
    if (this.circuits().length === 0) this.loadCircuits();
  }

  toggle(id: string): void {
    this.chosen.update(s => toggled(s, id));
  }

  toggleAllShown(): void {
    const ids = this.shown().map(c => c.id);
    this.chosen.update(s => (this.allShownChosen() ? without(s, ids) : withAll(s, ids)));
  }

  search(): void {
    this.error.set(null);
    this.starting.set(true);
    this.automations.runCircuitPhotos([...this.chosen()])
      .pipe(finalize(() => this.starting.set(false)))
      .subscribe({
        next: () => {
          this.chosen.set(new Set());
          this.visible.set(false);
          this.started.emit();
        },
        error: (err: HttpErrorResponse) => this.error.set(runError(err.status)),
      });
  }

  private loadCircuits(): void {
    this.loading.set(true);
    this.admin.circuits.list()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: list => this.circuits.set(list),
        error: () => this.error.set('Não foi possível carregar os circuitos. Feche e abra de novo.'),
      });
  }
}
