import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { concatMap, finalize, from, Observable, switchMap, takeWhile, tap, timer } from 'rxjs';
import { MessageService } from 'primeng/api';
import { SkeletonModule } from 'primeng/skeleton';
import { CircuitProposalCardComponent } from '../../components/circuit-proposal-card/circuit-proposal-card.component';
import { ConfirmBarComponent } from '../../components/confirm-bar/confirm-bar.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { AdminCircuit } from '../../models/admin.model';
import { apiMessage, CircuitDecision, CircuitInfoRun, CircuitProposal, runSummary } from '../../models/circuit-info.model';
import { ReviewStats } from '../../models/review';
import { AdminApiService } from '../../services/admin-api.service';
import { AdminCircuitInfoService } from '../../services/admin-circuit-info.service';

const POLL_MS = 2000;

/** Circuit data read from Wikidata, Wikipedia and Commons: the admin picks per proposal and confirms them all at once. */
@Component({
  selector: 'app-circuit-proposals-page',
  standalone: true,
  imports: [SkeletonModule, CircuitProposalCardComponent, ConfirmBarComponent, EmptyStateComponent, PageHeaderComponent],
  templateUrl: './circuit-proposals-page.component.html',
  styleUrl: './circuit-proposals-page.component.scss',
})
export class CircuitProposalsPageComponent implements OnInit {
  private readonly api = inject(AdminCircuitInfoService);
  private readonly admin = inject(AdminApiService);
  private readonly messages = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly proposals = signal<CircuitProposal[]>([]);
  /** The circuits as saved, so a card can show the current photo and layout next to the proposed ones. */
  readonly circuits = signal<ReadonlyMap<string, AdminCircuit>>(new Map());
  readonly drafts = signal<ReadonlyMap<string, CircuitDecision>>(new Map());
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly run = signal<CircuitInfoRun | null>(null);
  readonly running = computed(() => !!this.run()?.running);
  readonly stats = computed(() => statsOf(this.proposals().length, [...this.drafts().values()]));

  ngOnInit(): void {
    this.reload();
    this.api.run().subscribe({
      next: r => {
        if (r.running) this.follow(r);
      },
      error: () => undefined,
    });
  }

  reload(): void {
    this.loading.set(true);
    this.admin.circuits.list().subscribe({
      next: list => this.circuits.set(new Map(list.map(c => [c.id, c]))),
      error: () => undefined,
    });
    this.api.pendingProposals()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: list => this.show(list),
        error: (err: HttpErrorResponse) => this.fail(err, 'Não foi possível carregar as propostas.'),
      });
  }

  fetchAll(): void {
    this.api.fetchAll().subscribe({
      next: r => this.follow(r),
      error: (err: HttpErrorResponse) =>
        err.status === 409 ? this.follow(null) : this.fail(err, 'Não foi possível iniciar a busca.'),
    });
  }

  decide(id: string, decision: CircuitDecision | null): void {
    this.drafts.update(d => {
      const next = new Map(d);
      if (decision) next.set(id, decision);
      else next.delete(id);
      return next;
    });
  }

  clearDrafts(): void {
    this.drafts.set(new Map());
  }

  /** One request per proposal, in order; the first refusal stops the rest so the admin can read why. */
  save(): void {
    const { approving, rejecting } = this.stats();
    this.saving.set(true);
    from([...this.drafts()])
      .pipe(
        concatMap(([id, d]) => this.send(id, d).pipe(tap(() => this.saved(id)))),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        complete: () => this.notify('success', 'Gravado', `${approving} aprovadas e ${rejecting} rejeitadas.`),
        error: (err: HttpErrorResponse) => this.saveFailed(err),
      });
  }

  progress(r: CircuitInfoRun): number {
    return r.total ? Math.round((r.processed / r.total) * 100) : 0;
  }

  private send(id: string, d: CircuitDecision): Observable<void> {
    return d.decision === 'REJECT' ? this.api.reject(id) : this.api.approve(id, d.fields);
  }

  private follow(first: CircuitInfoRun | null): void {
    if (first) this.run.set(first);
    timer(POLL_MS, POLL_MS)
      .pipe(
        switchMap(() => this.api.run()),
        takeWhile(r => r.running, true),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: r => {
          this.run.set(r);
          if (!r.running) this.finished(r);
        },
        error: (err: HttpErrorResponse) => this.fail(err, 'Não foi possível acompanhar a busca.'),
      });
  }

  private finished(r: CircuitInfoRun): void {
    this.reload();
    const detail = r.warnings.length ? `${runSummary(r)} Avisos: ${r.warnings.join(' · ')}` : runSummary(r);
    this.notify(r.warnings.length || r.failed ? 'warn' : 'success', 'Busca concluída', detail);
  }

  private show(list: CircuitProposal[]): void {
    this.proposals.set(list);
    const ids = new Set(list.map(p => p.id));
    this.drafts.update(d => new Map([...d].filter(([id]) => ids.has(id))));
  }

  private saved(id: string): void {
    this.proposals.update(list => list.filter(p => p.id !== id));
    this.decide(id, null);
  }

  private saveFailed(err: HttpErrorResponse): void {
    if (err.status === 401) return;
    const name = this.proposals().find(p => err.url?.includes(p.id))?.circuitName;
    const prefix = name ? `${name}: ` : '';
    if (err.status === 400) {
      this.notify('error', 'Campo recusado', prefix + (apiMessage(err) ?? 'a API recusou um campo.'));
    } else if (err.status === 409 || err.status === 404) {
      this.notify('error', 'Circuito mudou', `${prefix}o circuito mudou ou a proposta já foi decidida. A lista foi recarregada; busque os dados de novo.`);
      this.reload();
    } else {
      this.fail(err, 'Algo deu errado. Tente de novo.');
    }
  }

  private fail(err: HttpErrorResponse, detail: string): void {
    if (err.status === 401) return;
    this.notify('error', 'Não deu certo', err.status === 0 ? 'Sem conexão com a API.' : detail);
  }

  private notify(severity: 'success' | 'warn' | 'error', summary: string, detail: string): void {
    this.messages.add({ severity, summary, detail, life: 10000 });
  }
}

function statsOf(total: number, picks: CircuitDecision[]): ReviewStats {
  return {
    total,
    byAction: { NEW: 0, CHANGED: total, REMOVED: 0 },
    approving: picks.filter(d => d.decision === 'APPROVE').length,
    rejecting: picks.filter(d => d.decision === 'REJECT').length,
  };
}
