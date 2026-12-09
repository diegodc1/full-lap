import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, Observable } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { byYearDesc, CircuitWinner, CircuitWinnerRequest, linkText } from '../../models/circuit-content.model';
import { apiErrorMessage, emptyToNull, httpsUrlValidator } from '../../models/admin-format';
import { AdminCircuitInfoService } from '../../services/admin-circuit-info.service';
import { httpsUrl } from '../../../../utils/source.utils';

const NEW = 'new';

/** Winners typed by the admin for categories without an automatic list; Wikidata rows are read only. */
@Component({
  selector: 'app-circuit-winners',
  standalone: true,
  imports: [NgTemplateOutlet, ReactiveFormsModule, InputTextModule],
  templateUrl: './circuit-winners.component.html',
  styleUrls: ['../admin-form.scss', '../circuit-content.scss'],
  host: { '(keydown.enter)': 'submitOnEnter($event)' },
})
export class CircuitWinnersComponent implements OnInit {
  private readonly api = inject(AdminCircuitInfoService);

  readonly circuitId = input.required<string>();

  readonly winners = signal<CircuitWinner[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly editing = signal<string | null>(null);
  readonly confirming = signal<string | null>(null);
  readonly status = signal<{ ok: boolean; text: string } | null>(null);
  readonly hasAutomatic = computed(() => this.winners().some(w => w.automatic));
  readonly NEW = NEW;
  readonly link = httpsUrl;
  readonly linkText = linkText;

  readonly editor = inject(FormBuilder).group({
    year: [null as number | null, [Validators.required, Validators.min(1900), Validators.max(2100)]],
    category: ['', [Validators.required, Validators.maxLength(60)]],
    driver: ['', [Validators.required, Validators.maxLength(120)]],
    sourceUrl: ['', [Validators.maxLength(500), httpsUrlValidator]],
  });

  ngOnInit(): void {
    this.api.winners(this.circuitId())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: list => this.winners.set([...list].sort(byYearDesc)),
        error: (err: HttpErrorResponse) => this.fail(err),
      });
  }

  startNew(): void {
    this.open(NEW, { year: null, category: '', driver: '', sourceUrl: '' });
  }

  edit(w: CircuitWinner): void {
    this.open(w.id, { ...w, sourceUrl: w.sourceUrl ?? '' });
  }

  close(): void {
    this.editing.set(null);
  }

  save(): void {
    if (this.editor.invalid) {
      this.editor.markAllAsTouched();
      return;
    }
    const v = this.editor.getRawValue();
    const body: CircuitWinnerRequest = {
      year: v.year!,
      category: v.category!.trim(),
      driver: v.driver!.trim(),
      sourceUrl: emptyToNull(v.sourceUrl),
    };
    const id = this.editing();
    const call = id === NEW
      ? this.api.createWinner(this.circuitId(), body)
      : this.api.updateWinner(this.circuitId(), id!, body);
    this.run(call, saved => {
      this.winners.update(list => (id === NEW ? [...list, saved] : list.map(w => (w.id === saved.id ? saved : w))).sort(byYearDesc));
      this.close();
      this.status.set({ ok: true, text: 'Vencedor salvo.' });
    });
  }

  remove(w: CircuitWinner): void {
    this.run(this.api.deleteWinner(this.circuitId(), w.id), () => {
      this.winners.update(list => list.filter(x => x.id !== w.id));
      this.confirming.set(null);
      this.status.set({ ok: true, text: 'Vencedor apagado.' });
    });
  }

  submitOnEnter(event: Event): void {
    if ((event.target as HTMLElement).tagName !== 'INPUT') return;
    event.preventDefault();
    if (this.editing()) this.save();
  }

  private open(id: string, fill: { year: number | null; category: string; driver: string; sourceUrl: string }): void {
    this.editor.reset(fill);
    this.confirming.set(null);
    this.editing.set(id);
  }

  private run<T>(call: Observable<T>, done: (value: T) => void): void {
    this.busy.set(true);
    this.status.set(null);
    call.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: done,
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  private fail(err: HttpErrorResponse): void {
    if (err.status !== 401) this.status.set({ ok: false, text: apiErrorMessage(err) });
  }
}
