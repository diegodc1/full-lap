import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { concatMap, finalize, from, Observable, tap } from 'rxjs';
import { MessageService } from 'primeng/api';
import { SkeletonModule } from 'primeng/skeleton';
import { ConfirmBarComponent } from '../../components/confirm-bar/confirm-bar.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { TransmissionProposalCardComponent } from '../../components/transmission-proposal-card/transmission-proposal-card.component';
import { Drafts, withDecision } from '../../models/decisions';
import { Decision } from '../../models/import.model';
import { draftStats } from '../../models/review';
import { transmissionProposalError } from '../../models/run-error';
import { TransmissionProposal } from '../../models/transmission-proposal.model';
import { AdminTransmissionProposalsService } from '../../services/admin-transmission-proposals.service';

/** Channels found by the AI and by YouTube: pick per card or for all at once, then confirm to change the site. */
@Component({
  selector: 'app-transmission-proposals-page',
  standalone: true,
  imports: [SkeletonModule, ConfirmBarComponent, EmptyStateComponent, PageHeaderComponent, TransmissionProposalCardComponent],
  templateUrl: './transmission-proposals-page.component.html',
  styleUrl: './transmission-proposals-page.component.scss',
})
export class TransmissionProposalsPageComponent implements OnInit {
  private readonly api = inject(AdminTransmissionProposalsService);
  private readonly messages = inject(MessageService);

  readonly proposals = signal<TransmissionProposal[]>([]);
  readonly drafts = signal<Drafts>(new Map());
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly stats = computed(() => draftStats(this.proposals().length, this.drafts().values()));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: list => this.show(list),
        error: (err: HttpErrorResponse) => this.error.set(transmissionProposalError(err.status)),
      });
  }

  decide(id: string, decision: Decision | null): void {
    this.drafts.update(d => withDecision(d, [id], decision));
  }

  decideAll(decision: Decision): void {
    this.drafts.update(d => withDecision(d, this.proposals().map(p => p.id), decision));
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
        concatMap(([id, decision]) => this.send(id, decision).pipe(tap(() => this.saved(id)))),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        complete: () => this.notify('success', 'Gravado', `${approving} aprovadas e ${rejecting} rejeitadas.`),
        error: (err: HttpErrorResponse) => this.saveFailed(err),
      });
  }

  private send(id: string, decision: Decision): Observable<void> {
    return decision === 'REJECT' ? this.api.reject(id) : this.api.approve(id);
  }

  private show(list: TransmissionProposal[]): void {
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
    this.notify('error', 'Proposta não gravada', transmissionProposalError(err.status));
    if (err.status === 404 || err.status === 409) this.load();
  }

  private notify(severity: 'success' | 'error', summary: string, detail: string): void {
    this.messages.add({ severity, summary, detail, life: 8000 });
  }
}
