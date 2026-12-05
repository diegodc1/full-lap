import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { MessageService } from 'primeng/api';
import { SkeletonModule } from 'primeng/skeleton';
import { ToastModule } from 'primeng/toast';
import { AuthService } from '../../../core/auth/auth.service';
import { ConfirmBarComponent } from '../components/confirm-bar/confirm-bar.component';
import { CategoryMarkComponent } from '../components/category-mark/category-mark.component';
import { ConfirmDecisionsComponent } from '../components/confirm-decisions/confirm-decisions.component';
import { EmptyStateComponent } from '../components/empty-state/empty-state.component';
import { FlowStepsComponent } from '../components/flow-steps/flow-steps.component';
import { ProposalCardComponent } from '../components/proposal-card/proposal-card.component';
import { ReviewSummaryComponent } from '../components/review-summary/review-summary.component';
import { RunHistoryComponent } from '../components/run-history/run-history.component';
import { SearchDialogComponent } from '../components/search-dialog/search-dialog.component';
import { Choices, Drafts, eventName, Names, onlyListed, summarize, toRequest, withDecision, withName } from '../models/decisions';
import { defaultChoice, hasManySources, SourceChoice } from '../models/sources';
import { DecideError, Decision, ImportRun, Proposal, ProposalAction } from '../models/import.model';
import { categoryLabel } from '../models/import-labels';
import { CategoryGroup, currentStep, groupByCategory, reviewStats } from '../models/review';
import { AdminImportService } from '../services/admin-import.service';

/** Searches calendars, then picks a decision per proposal and saves them all at once. */
@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    SkeletonModule, ToastModule, CategoryMarkComponent, ConfirmBarComponent, ConfirmDecisionsComponent, EmptyStateComponent,
    FlowStepsComponent, ProposalCardComponent, ReviewSummaryComponent, RunHistoryComponent, SearchDialogComponent,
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
  readonly drafts = signal<Drafts>(new Map());
  readonly names = signal<Names>(new Map());
  readonly choices = signal<Choices>(new Map());
  readonly category = signal<string | null>(null);
  readonly action = signal<ProposalAction | null>(null);

  readonly categoryOptions = computed(() =>
    groupByCategory(this.proposals()).map(g => ({ value: g.category, label: categoryLabel(g.category), count: g.proposals.length }))
  );
  readonly shown = computed(() =>
    this.proposals().filter(p => (!this.category() || p.category === this.category()) && (!this.action() || p.action === this.action()))
  );
  readonly groups = computed(() => groupByCategory(this.shown()));
  readonly stats = computed(() => reviewStats(this.proposals(), this.drafts()));
  readonly step = computed(() => (this.confirming() ? 3 : currentStep(this.proposals().length, this.drafts().size)));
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
    if (run.status !== 'FAILED') {
      this.reload();
    } else {
      this.runs.update(list => [run, ...list.filter(r => r.id !== run.id)]);
    }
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

  decideGroup(group: CategoryGroup, decision: Decision): void {
    this.drafts.update(d => withDecision(d, group.proposals.map(p => p.id), decision));
  }

  toggleCategory(category: string): void {
    this.category.update(c => (c === category ? null : category));
  }

  clearFilters(): void {
    this.category.set(null);
    this.action.set(null);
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

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/admin/login']);
  }

  private show(proposals: Proposal[], runs: ImportRun[]): void {
    this.proposals.set(proposals);
    this.runs.set(runs);
    this.drafts.update(d => onlyListed(d, proposals));
    this.names.update(n => onlyListed(n, proposals));
    this.choices.update(c => new Map(proposals.filter(hasManySources).map(p => [p.id, c.get(p.id) ?? defaultChoice(p)])));
  }

  private saved(): void {
    const { approving: approved, rejecting: rejected } = this.stats();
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
