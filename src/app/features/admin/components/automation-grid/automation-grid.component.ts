import { Component, computed, inject, model, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MessageService } from 'primeng/api';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { AutomationJob, AutomationJobInfo, CategoryAutomations } from '../../models/automation.model';
import { automationError } from '../../models/run-error';
import { AdminAutomationsService } from '../../services/admin-automations.service';
import { CircuitPhotoSearchComponent } from '../circuit-photo-search/circuit-photo-search.component';
import { RunStatusComponent } from '../run-status/run-status.component';

const key = (job: AutomationJob, category: string | null) => `${job}:${category ?? '*'}`;

/** Category by automation: what each category supports, where it reads from, and the switch to turn it off. */
@Component({
  selector: 'app-automation-grid',
  standalone: true,
  imports: [FormsModule, RouterLink, CircuitPhotoSearchComponent, RunStatusComponent, ToggleSwitchModule],
  templateUrl: './automation-grid.component.html',
  styleUrl: './automation-grid.component.scss',
})
export class AutomationGridComponent {
  private readonly api = inject(AdminAutomationsService);
  private readonly messages = inject(MessageService);

  readonly jobs = model<AutomationJobInfo[]>([]);
  readonly rows = model<CategoryAutomations[]>([]);

  readonly saving = signal<ReadonlySet<string>>(new Set());
  readonly starting = signal<ReadonlySet<string>>(new Set());

  readonly columns = computed(() => this.jobs().filter(j => j.perCategory));

  readonly cell = (row: CategoryAutomations, job: AutomationJob) => row.functions.find(f => f.job === job) ?? null;
  readonly isSaving = (job: AutomationJob, category: string) => this.saving().has(key(job, category));
  readonly isStarting = (job: AutomationJob, category: string | null) => this.starting().has(key(job, category));

  toggle(row: CategoryAutomations, job: AutomationJob, enabled: boolean): void {
    const id = key(job, row.category);
    this.setEnabled(row.category, job, enabled);
    this.saving.update(s => new Set(s).add(id));
    this.api.setEnabled(row.category, job, enabled)
      .pipe(finalize(() => this.saving.update(s => without(s, id))))
      .subscribe({
        next: () => this.toast('success', enabled ? 'Ligada' : 'Desligada', `${this.jobLabel(job)} · ${row.categoryName}`),
        error: (err: HttpErrorResponse) => {
          this.setEnabled(row.category, job, !enabled);
          this.fail(err, 'Mudança desfeita');
        },
      });
  }

  runNow(job: AutomationJob, category: string | null = null): void {
    const id = key(job, category);
    this.starting.update(s => new Set(s).add(id));
    this.api.run(job, category)
      .pipe(finalize(() => this.starting.update(s => without(s, id))))
      .subscribe({
        next: () => {
          this.markRunning(job, category);
          this.toast('info', 'Execução iniciada', 'Acompanhe o resultado na aba Execuções.');
        },
        error: (err: HttpErrorResponse) => this.fail(err, err.status === 409 ? 'Já está rodando' : 'Não deu para rodar'),
      });
  }

  photoSearchStarted(): void {
    this.markRunning('CIRCUIT_PHOTOS', null);
    this.toast('info', 'Busca de fotos iniciada', 'Quando terminar, escolha as fotos em Fotos dos circuitos.');
  }

  jobLabel(job: AutomationJob): string {
    return this.jobs().find(j => j.job === job)?.label ?? job;
  }

  /** Shows the run as going at once; the page's next refresh brings the real state. */
  private markRunning(job: AutomationJob, category: string | null): void {
    this.jobs.update(jobs => jobs.map(j => (j.job === job ? { ...j, running: true } : j)));
    this.rows.update(rows => rows.map(r => category !== null && r.category !== category ? r : {
      ...r,
      functions: r.functions.map(f => (f.job === job && f.supported && f.enabled ? { ...f, running: true } : f)),
    }));
  }

  private setEnabled(category: string, job: AutomationJob, enabled: boolean): void {
    this.rows.update(rows => rows.map(r => r.category !== category ? r : {
      ...r,
      functions: r.functions.map(f => (f.job === job ? { ...f, enabled } : f)),
    }));
  }

  private fail(err: HttpErrorResponse, summary: string): void {
    if (err.status === 401) return;
    this.messages.add({ severity: err.status === 409 ? 'warn' : 'error', summary, detail: automationError(err.status), life: 6000 });
  }

  private toast(severity: 'success' | 'info', summary: string, detail: string): void {
    this.messages.add({ severity, summary, detail, life: 3000 });
  }
}

function without(set: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(set);
  next.delete(id);
  return next;
}
