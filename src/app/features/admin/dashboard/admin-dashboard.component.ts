import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { AuthService } from '../../../core/auth/auth.service';
import { ConfirmDecisionsComponent } from '../components/confirm-decisions/confirm-decisions.component';
import { ProposalCardComponent } from '../components/proposal-card/proposal-card.component';
import { RunHistoryComponent } from '../components/run-history/run-history.component';
import { SearchDialogComponent } from '../components/search-dialog/search-dialog.component';
import { Choices, Drafts, eventName, Names, onlyListed, summarize, toRequest, withDecision, withName } from '../models/decisions';
import { defaultChoice, hasManySources, SourceChoice } from '../models/sources';
import { DecideError, Decision, ImportRun, Proposal, ProposalAction } from '../models/import.model';
import { ACTION_LABELS, categoryLabel } from '../models/import-labels';
import { AdminImportService } from '../services/admin-import.service';
import { Selection, toggled, withAll, without } from './selection';

/** Searches calendars, then picks a decision per proposal and saves them all at once. */
@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    FormsModule, ButtonModule, CheckboxModule, ProgressSpinnerModule, SelectModule, ToastModule,
    ConfirmDecisionsComponent, ProposalCardComponent, RunHistoryComponent, SearchDialogComponent,
  ],
  providers: [MessageService],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(AdminImportService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly messages = inject(MessageService);

  readonly proposals = signal<Proposal[]>([]);
  readonly runs = signal<ImportRun[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly confirming = signal(false);
  readonly selected = signal<Selection>(new Set());
  readonly drafts = signal<Drafts>(new Map());
  readonly names = signal<Names>(new Map());
  readonly choices = signal<Choices>(new Map());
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
  readonly approving = computed(() => [...this.drafts().values()].filter(d => d === 'APPROVE').length);
  readonly rejecting = computed(() => this.drafts().size - this.approving());
  readonly summary = computed(() => summarize(this.proposals(), this.drafts(), this.names(), this.choices()));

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

  afterSearch(run: ImportRun): void {
    if (run.status !== 'FAILED') this.reload();
  }

  decide(id: string, decision: Decision | null): void {
    this.drafts.update(d => withDecision(d, [id], decision));
  }

  rename(id: string, name: string | undefined): void {
    this.names.update(n => withName(n, id, name));
  }

  choose(id: string, choice: SourceChoice): void {
    this.choices.update(c => new Map(c).set(id, choice));
  }

  decideMarked(decision: Decision): void {
    this.drafts.update(d => withDecision(d, this.marked(), decision));
    this.selected.update(s => without(s, this.marked()));
  }

  clearDrafts(): void {
    this.drafts.set(new Map());
  }

  save(): void {
    this.saving.set(true);
    this.api.decide(toRequest(this.drafts(), this.names(), this.choices()))
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => this.saved(),
        error: err => this.saveFailed(err),
      });
  }

  toggle(id: string): void {
    this.selected.update(s => toggled(s, id));
  }

  toggleAll(): void {
    const ids = this.shown().map(p => p.id);
    this.selected.update(s => (this.allMarked() ? without(s, ids) : withAll(s, ids)));
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/admin/login']);
  }

  private show(proposals: Proposal[], runs: ImportRun[]): void {
    this.proposals.set(proposals);
    this.runs.set(runs);
    this.selected.set(new Set());
    this.drafts.update(d => onlyListed(d, proposals));
    this.names.update(n => onlyListed(n, proposals));
    this.choices.update(c => new Map(proposals.filter(hasManySources).map(p => [p.id, c.get(p.id) ?? defaultChoice(p)])));
  }

  private saved(): void {
    const [approved, rejected] = [this.approving(), this.rejecting()];
    const done = new Set(this.drafts().keys());
    this.proposals.update(list => list.filter(p => !done.has(p.id)));
    this.clearDrafts();
    this.confirming.set(false);
    this.notify('success', 'Gravado', `${approved} aprovadas e ${rejected} rejeitadas.`);
  }

  private saveFailed(err: HttpErrorResponse): void {
    this.confirming.set(false);
    if (err.status === 401) return;
    const body = err.error as DecideError | null;
    const p = this.proposals().find(x => x.id === body?.proposalId);
    const reason = err.status === 400 && p ? `a escolha de fontes não foi aceita${body?.message ? ` (${body.message})` : ''}.` : errorMessage(err.status);
    this.notify('error', 'Nada foi gravado', (p ? `"${eventName(p)}": ` : '') + reason);
  }

  private fail(err: HttpErrorResponse): void {
    if (err.status !== 401) this.notify('error', 'Não deu certo', errorMessage(err.status));
  }

  private notify(severity: 'success' | 'error', summary: string, detail: string): void {
    this.messages.add({ severity, summary, detail, life: 8000 });
  }
}

function errorMessage(status: number): string {
  switch (status) {
    case 0:
      return 'Sem conexão com a API.';
    case 400:
      return 'Pedido inválido: uma proposta aparece duas vezes. Recarregue a lista.';
    case 404:
      return 'Uma proposta não existe mais. Recarregue a lista.';
    case 409:
      return 'Uma proposta já foi decidida, o evento não existe mais ou o nome já existe na temporada. Recarregue a lista.';
    default:
      return 'Algo deu errado. Tente de novo.';
  }
}
