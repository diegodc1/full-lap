import { Component, computed, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { apiMessage, WikidataCandidate, wikidataPage } from '../../models/circuit-info.model';
import { AdminCircuitInfoService } from '../../services/admin-circuit-info.service';

/** The circuit's Wikidata item: typed, picked from the API's suggestions, and the button to read its data. */
@Component({
  selector: 'app-circuit-wikidata',
  standalone: true,
  imports: [ReactiveFormsModule, InputTextModule],
  templateUrl: './circuit-wikidata.component.html',
  styleUrls: ['../admin-form.scss', './circuit-wikidata.component.scss'],
})
export class CircuitWikidataComponent {
  private readonly api = inject(AdminCircuitInfoService);

  readonly control = input.required<FormControl<string | null>>();
  readonly circuitId = input<string | null>(null);
  readonly savedId = input<string | null>(null);

  readonly candidates = signal<WikidataCandidate[] | null>(null);
  readonly suggesting = signal(false);
  readonly fetching = signal(false);
  readonly status = signal<{ ok: boolean; text: string } | null>(null);

  readonly canSuggest = computed(() => !!this.circuitId() && !this.savedId());
  readonly canFetch = computed(() => !!this.circuitId() && !!this.savedId());
  readonly page = wikidataPage;

  suggest(): void {
    this.suggesting.set(true);
    this.status.set(null);
    this.api.suggestions(this.circuitId()!)
      .pipe(finalize(() => this.suggesting.set(false)))
      .subscribe({
        next: list => this.showCandidates(list.slice(0, 5)),
        error: (err: HttpErrorResponse) => this.fail(err, 'Não foi possível buscar sugestões.'),
      });
  }

  pick(c: WikidataCandidate): void {
    this.control().setValue(c.id);
    this.control().markAsDirty();
    this.candidates.set(null);
    this.status.set({ ok: true, text: `${c.id} escolhido. Salve o circuito para confirmar.` });
  }

  fetch(): void {
    this.fetching.set(true);
    this.status.set(null);
    this.api.fetch(this.circuitId()!)
      .pipe(finalize(() => this.fetching.set(false)))
      .subscribe({
        next: () => this.status.set({ ok: true, text: 'Busca iniciada. O que mudar aparece em Propostas de circuito.' }),
        error: (err: HttpErrorResponse) => this.fail(err, 'Não foi possível iniciar a busca.'),
      });
  }

  private showCandidates(list: WikidataCandidate[]): void {
    this.candidates.set(list);
    if (!list.length) this.status.set({ ok: false, text: 'A Wikidata não sugeriu nenhum item. Digite o código.' });
  }

  private fail(err: HttpErrorResponse, fallback: string): void {
    if (err.status === 401) return;
    this.status.set({ ok: false, text: err.status === 0 ? 'Sem conexão com a API.' : apiMessage(err) ?? fallback });
  }
}
