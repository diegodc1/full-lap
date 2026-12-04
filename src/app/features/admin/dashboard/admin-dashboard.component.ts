import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, forkJoin, Observable } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { AuthService } from '../../../core/auth/auth.service';
import { ProposalCardComponent } from '../components/proposal-card/proposal-card.component';
import { RunHistoryComponent } from '../components/run-history/run-history.component';
import { ImportRun, Proposal, ProposalAction } from '../models/import.model';
import { ACTION_LABELS, categoryLabel, RUN_STATUS_LABELS } from '../models/import-labels';
import { AdminImportService } from '../services/admin-import.service';
import { Selection, toggled, withAll, without } from './selection';

type Batch = (ids: string[]) => Observable<void>;

/** Pending calendar proposals to approve or reject, and the import runs. */
@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    FormsModule, ButtonModule, CheckboxModule, ConfirmDialogModule, ProgressSpinnerModule, SelectModule,
    ToastModule, ProposalCardComponent, RunHistoryComponent,
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(AdminImportService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirmation = inject(ConfirmationService);
  private readonly messages = inject(MessageService);

  readonly proposals = signal<Proposal[]>([]);
  readonly runs = signal<ImportRun[]>([]);
  readonly loading = signal(true);
  readonly running = signal(false);
  readonly batching = signal(false);
  readonly busy = signal<Selection>(new Set());
  readonly selected = signal<Selection>(new Set());
  readonly category = signal<string | null>(null);
  readonly action = signal<ProposalAction | null>(null);

  readonly actionOptions = (['NEW', 'CHANGED', 'REMOVED'] as const).map(value => ({
    value,
    label: ACTION_LABELS[value],
  }));
  readonly categoryOptions = computed(() =>
    [...new Set(this.proposals().map(p => p.category))].map(value => ({ value, label: categoryLabel(value) }))
  );
  readonly shown = computed(() =>
    this.proposals().filter(p => (!this.category() || p.category === this.category()) && (!this.action() || p.action === this.action()))
  );
  readonly marked = computed(() => this.shown().filter(p => this.selected().has(p.id)).map(p => p.id));
  readonly allMarked = computed(() => this.shown().length > 0 && this.marked().length === this.shown().length);

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    forkJoin({ proposals: this.api.pendingProposals(), runs: this.api.runs() })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ proposals, runs }) => this.show(proposals, runs),
        error: err => this.fail(err),
      });
  }

  runNow(): void {
    this.running.set(true);
    this.api.runNow()
      .pipe(finalize(() => this.running.set(false)))
      .subscribe({
        next: run => this.afterRun(run),
        error: err => this.fail(err),
      });
  }

  approve(p: Proposal, name?: string): void {
    this.decide(p.id, this.api.approve(p.id, name), 'Proposta aprovada.');
  }

  reject(p: Proposal): void {
    this.decide(p.id, this.api.reject(p.id), 'Proposta rejeitada.');
  }

  approveMarked(): void {
    this.confirmBatch('Aprovar', ids => this.api.approveAll(ids), 'aprovadas', 'success');
  }

  rejectMarked(): void {
    this.confirmBatch('Rejeitar', ids => this.api.rejectAll(ids), 'rejeitadas', 'danger');
  }

  toggle(id: string): void {
    this.selected.update(s => toggled(s, id));
  }

  toggleAll(): void {
    const ids = this.shown().map(p => p.id);
    this.selected.update(s => (this.allMarked() ? without(s, ids) : withAll(s, ids)));
  }

  isBusy(id: string): boolean {
    return this.busy().has(id) || this.batching();
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/admin/login']);
  }

  private show(proposals: Proposal[], runs: ImportRun[]): void {
    this.proposals.set(proposals);
    this.runs.set(runs);
    this.selected.set(new Set());
  }

  private afterRun(run: ImportRun): void {
    const detail = run.error ?? `${run.proposalsCreated ?? 0} propostas novas.`;
    this.notify(run.status === 'FAILED' ? 'error' : 'success', RUN_STATUS_LABELS[run.status], detail);
    this.reload();
  }

  private decide(id: string, call: Observable<void>, done: string): void {
    this.busy.update(s => withAll(s, [id]));
    call.pipe(finalize(() => this.busy.update(s => without(s, [id])))).subscribe({
      next: () => this.drop([id], done),
      error: err => this.fail(err),
    });
  }

  private confirmBatch(verb: string, call: Batch, done: string, severity: 'success' | 'danger'): void {
    const ids = this.marked();
    this.confirmation.confirm({
      header: `${verb} ${ids.length} ${ids.length === 1 ? 'proposta' : 'propostas'}?`,
      message: 'O lote é aplicado de uma vez: se um item falhar, nenhum muda.',
      acceptLabel: verb,
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity },
      rejectButtonProps: { severity: 'secondary', text: true },
      accept: () => this.runBatch(ids, call, `${ids.length} propostas ${done}.`),
    });
  }

  private runBatch(ids: string[], call: Batch, done: string): void {
    this.batching.set(true);
    call(ids)
      .pipe(finalize(() => this.batching.set(false)))
      .subscribe({
        next: () => this.drop(ids, done),
        error: err => this.fail(err),
      });
  }

  private drop(ids: string[], done: string): void {
    const gone = new Set(ids);
    this.proposals.update(list => list.filter(p => !gone.has(p.id)));
    this.selected.update(s => without(s, ids));
    this.notify('success', 'Pronto', done);
  }

  private fail(err: HttpErrorResponse): void {
    if (err.status !== 401) this.notify('error', 'Não deu certo', errorMessage(err.status));
  }

  private notify(severity: 'success' | 'error', summary: string, detail: string): void {
    this.messages.add({ severity, summary, detail, life: 6000 });
  }
}

function errorMessage(status: number): string {
  switch (status) {
    case 0:
      return 'Sem conexão com a API.';
    case 400:
      return 'Nenhuma proposta marcada.';
    case 404:
      return 'Proposta não encontrada. Recarregue a lista.';
    case 409:
      return 'A proposta já foi decidida, o evento não existe mais ou o nome já existe na temporada. Recarregue a lista, ou aprove esse item sozinho com outro nome.';
    default:
      return 'Algo deu errado. Tente de novo.';
  }
}
