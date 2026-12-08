import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { MessageService } from 'primeng/api';
import { SkeletonModule } from 'primeng/skeleton';
import { CategoryMarkComponent } from '../../components/category-mark/category-mark.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { StandingsProposalComponent } from '../../components/standings-proposal/standings-proposal.component';
import { StandingsSearchDialogComponent } from '../../components/standings-search-dialog/standings-search-dialog.component';
import { StandingProposal, StandingsRunResult } from '../../models/standings.model';
import { decisionError, groupStandings, KIND_LABELS, runSummary } from '../../models/standings-review';
import { AdminStandingsService } from '../../services/admin-standings.service';

type Decision = 'approve' | 'reject';

/** Standings read from the official sites: the admin approves or rejects each table before the site shows it. */
@Component({
  selector: 'app-standings-page',
  standalone: true,
  imports: [
    SkeletonModule, CategoryMarkComponent, EmptyStateComponent, PageHeaderComponent, StandingsProposalComponent,
    StandingsSearchDialogComponent,
  ],
  templateUrl: './standings-page.component.html',
  styleUrl: './standings-page.component.scss',
})
export class StandingsPageComponent implements OnInit {
  private readonly api = inject(AdminStandingsService);
  private readonly messages = inject(MessageService);

  readonly proposals = signal<StandingProposal[]>([]);
  readonly loading = signal(true);
  readonly search = viewChild.required(StandingsSearchDialogComponent);
  readonly running = computed(() => this.search().running());
  readonly deciding = signal<ReadonlySet<string>>(new Set());
  readonly category = signal<string | null>(null);

  readonly allGroups = computed(() => groupStandings(this.proposals()));
  readonly groups = computed(() => this.allGroups().filter(g => !this.category() || g.category === this.category()));

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.api.pendingProposals()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: list => this.show(list),
        error: (err: HttpErrorResponse) => this.fail('Não deu certo', err, 'Não foi possível carregar as propostas.'),
      });
  }

  searchNow(): void {
    this.search().open();
  }

  searched(result: StandingsRunResult): void {
    this.reload();
    if (this.search().visible()) return;
    const warnings = result.warnings ?? [];
    const detail = warnings.length ? `${runSummary(result)} Avisos: ${warnings.join(' · ')}` : runSummary(result);
    this.notify(warnings.length ? 'warn' : 'success', 'Busca concluída', detail);
  }

  toggleCategory(category: string): void {
    this.category.update(c => (c === category ? null : category));
  }

  decide(p: StandingProposal, decision: Decision): void {
    this.setDeciding(p.id, true);
    (decision === 'approve' ? this.api.approve(p.id) : this.api.reject(p.id))
      .pipe(finalize(() => this.setDeciding(p.id, false)))
      .subscribe({
        next: () => this.decided(p, decision),
        error: (err: HttpErrorResponse) => this.decisionFailed(err),
      });
  }

  private show(list: StandingProposal[]): void {
    this.proposals.set(list);
    if (this.category() && !list.some(p => p.category === this.category())) this.category.set(null);
  }

  private decided(p: StandingProposal, decision: Decision): void {
    this.proposals.update(list => list.filter(x => x.id !== p.id));
    const table = `${KIND_LABELS[p.kind]} ${p.seasonYear} · ${p.categoryName}`;
    this.notify('success', decision === 'approve' ? 'Aprovada' : 'Rejeitada',
      decision === 'approve' ? `${table} já aparece no site.` : `${table} não foi gravada.`);
  }

  private decisionFailed(err: HttpErrorResponse): void {
    if (err.status === 401) return;
    this.notify('error', err.status === 409 ? 'Proposta desatualizada' : 'Nada foi gravado', decisionError(err.status));
    if (err.status === 404 || err.status === 409) this.reload();
  }

  private fail(summary: string, err: HttpErrorResponse, detail: string): void {
    if (err.status === 401) return;
    this.notify('error', summary, err.status === 0 ? 'Sem conexão com a API.' : detail);
  }

  private setDeciding(id: string, on: boolean): void {
    this.deciding.update(set => {
      const next = new Set(set);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  private notify(severity: 'success' | 'warn' | 'error', summary: string, detail: string): void {
    this.messages.add({ severity, summary, detail, life: 10000 });
  }
}
