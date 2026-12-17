import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, Observable } from 'rxjs';
import { MessageService } from 'primeng/api';
import { SkeletonModule } from 'primeng/skeleton';
import { CircuitPhotoCardComponent } from '../../components/circuit-photo-card/circuit-photo-card.component';
import { CircuitPhotoSearchComponent } from '../../components/circuit-photo-search/circuit-photo-search.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { CircuitPhotoProposal } from '../../models/circuit-photo.model';
import { photoError } from '../../models/run-error';
import { AdminCircuitPhotosService } from '../../services/admin-circuit-photos.service';

/** Real photos found for the circuits the admin chose: one pick per circuit becomes its photo, with credit and licence. */
@Component({
  selector: 'app-circuit-photos-page',
  standalone: true,
  imports: [SkeletonModule, CircuitPhotoCardComponent, CircuitPhotoSearchComponent, EmptyStateComponent, PageHeaderComponent],
  templateUrl: './circuit-photos-page.component.html',
  styleUrl: './circuit-photos-page.component.scss',
})
export class CircuitPhotosPageComponent implements OnInit {
  private readonly api = inject(AdminCircuitPhotosService);
  private readonly messages = inject(MessageService);

  readonly proposals = signal<CircuitPhotoProposal[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly busy = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.pending()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: list => this.proposals.set(list),
        error: (err: HttpErrorResponse) => this.error.set(photoError(err.status)),
      });
  }

  searchStarted(): void {
    this.toast('info', 'Busca iniciada', 'As opções aparecem aqui quando a busca terminar. Clique em Atualizar.');
  }

  approve(proposal: CircuitPhotoProposal, fileName: string): void {
    this.act(proposal, this.api.approve(proposal.id, fileName), () => {
      this.remove(proposal);
      this.toast('success', 'Foto salva', proposal.circuitName);
    });
  }

  discard(proposal: CircuitPhotoProposal): void {
    this.act(proposal, this.api.discard(proposal.id), () => this.remove(proposal));
  }

  searchOthers(proposal: CircuitPhotoProposal): void {
    this.act(proposal, this.api.searchOthers(proposal.id), fresh =>
      this.proposals.update(list => list.map(p => (p.id === fresh.id ? fresh : p))));
  }

  private act<T>(proposal: CircuitPhotoProposal, call: Observable<T>, done: (result: T) => void): void {
    this.busy.set(proposal.id);
    call.pipe(finalize(() => this.busy.set(null))).subscribe({
      next: done,
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  private remove(proposal: CircuitPhotoProposal): void {
    this.proposals.update(list => list.filter(p => p.id !== proposal.id));
  }

  private fail(err: HttpErrorResponse): void {
    if (err.status === 401) return;
    this.messages.add({ severity: err.status === 404 ? 'warn' : 'error', summary: 'Fotos dos circuitos', detail: photoError(err.status), life: 6000 });
  }

  private toast(severity: 'success' | 'info', summary: string, detail: string): void {
    this.messages.add({ severity, summary, detail, life: 4000 });
  }
}
