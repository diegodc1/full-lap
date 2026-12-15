import { Component, computed, inject, input, model, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { MessageService } from 'primeng/api';
import { TagModule } from 'primeng/tag';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import {
  AutomationJob, AutomationJobInfo, brasiliaTime, CategoryAutomations, CategoryFunction, STATUS_LABELS, STATUS_SEVERITY,
} from '../../models/automation.model';
import { automationError } from '../../models/run-error';
import { AdminAutomationsService } from '../../services/admin-automations.service';

const key = (job: AutomationJob, category: string | null) => `${job}:${category ?? '*'}`;

/** Category by automation: what each category supports, where it reads from, and the switch to turn it off. */
@Component({
  selector: 'app-automation-grid',
  standalone: true,
  imports: [FormsModule, TagModule, ToggleSwitchModule],
  templateUrl: './automation-grid.component.html',
  styleUrl: './automation-grid.component.scss',
})
export class AutomationGridComponent {
  private readonly api = inject(AdminAutomationsService);
  private readonly messages = inject(MessageService);

  readonly jobs = input<AutomationJobInfo[]>([]);
  readonly rows = model<CategoryAutomations[]>([]);

  readonly saving = signal<ReadonlySet<string>>(new Set());
  readonly running = signal<ReadonlySet<string>>(new Set());

  readonly columns = computed(() => this.jobs().filter(j => j.perCategory));

  readonly when = brasiliaTime;
  readonly statusLabel = (fn: CategoryFunction) => (fn.lastRun ? STATUS_LABELS[fn.lastRun.status] ?? fn.lastRun.status : '');
  readonly severity = (fn: CategoryFunction) => (fn.lastRun ? STATUS_SEVERITY[fn.lastRun.status] ?? 'secondary' : 'secondary');
  readonly cell = (row: CategoryAutomations, job: AutomationJob) => row.functions.find(f => f.job === job) ?? null;
  readonly isSaving = (job: AutomationJob, category: string) => this.saving().has(key(job, category));
  readonly isRunning = (job: AutomationJob, category: string | null) => this.running().has(key(job, category));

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
    this.running.update(s => new Set(s).add(id));
    this.api.run(job, category)
      .pipe(finalize(() => this.running.update(s => without(s, id))))
      .subscribe({
        next: () => this.toast('info', 'Execução iniciada', 'Acompanhe o resultado na aba Execuções.'),
        error: (err: HttpErrorResponse) => this.fail(err, err.status === 409 ? 'Já está rodando' : 'Não deu para rodar'),
      });
  }

  jobLabel(job: AutomationJob): string {
    return this.jobs().find(j => j.job === job)?.label ?? job;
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
