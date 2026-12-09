import { Component, inject, input, OnInit, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, Observable } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import {
  CircuitFact, CircuitFactRequest, FACT_MAX, FactSuggestion, FactSuggestions, linkText, moved, suggestionError,
} from '../../models/circuit-content.model';
import { apiErrorMessage, httpsUrlValidator } from '../../models/admin-format';
import { AdminCircuitInfoService } from '../../services/admin-circuit-info.service';
import { httpsUrl } from '../../../../utils/source.utils';

const NEW = 'new';

type Status = { ok: boolean; text: string } | null;

const sorted = (list: CircuitFact[]): CircuitFact[] => [...list].sort((a, b) => a.position - b.position);

/** The circuit's curiosities, saved one by one, and the Gemini suggestions the admin may accept. */
@Component({
  selector: 'app-circuit-facts',
  standalone: true,
  imports: [NgTemplateOutlet, ReactiveFormsModule, InputTextModule, TextareaModule],
  templateUrl: './circuit-facts.component.html',
  styleUrls: ['../admin-form.scss', '../circuit-content.scss', './circuit-facts.component.scss'],
  host: { '(keydown.enter)': 'submitOnEnter($event)' },
})
export class CircuitFactsComponent implements OnInit {
  private readonly api = inject(AdminCircuitInfoService);

  readonly circuitId = input.required<string>();

  readonly facts = signal<CircuitFact[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly editing = signal<string | null>(null);
  readonly confirming = signal<string | null>(null);
  readonly suggesting = signal(false);
  readonly found = signal<FactSuggestions | null>(null);
  readonly status = signal<Status>(null);
  readonly max = FACT_MAX;
  readonly NEW = NEW;
  readonly link = httpsUrl;
  readonly linkText = linkText;

  readonly editor = inject(FormBuilder).nonNullable.group({
    text: ['', [Validators.required, Validators.maxLength(FACT_MAX)]],
    sourceUrl: ['', [Validators.required, Validators.maxLength(500), httpsUrlValidator]],
  });

  ngOnInit(): void {
    this.api.facts(this.circuitId())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: list => this.facts.set(sorted(list)),
        error: (err: HttpErrorResponse) => this.fail(err),
      });
  }

  startNew(fill: CircuitFactRequest = { text: '', sourceUrl: '' }): void {
    this.open(NEW, fill);
  }

  edit(fact: CircuitFact): void {
    this.open(fact.id, fact);
  }

  close(): void {
    this.editing.set(null);
  }

  save(): void {
    if (this.editor.invalid) {
      this.editor.markAllAsTouched();
      return;
    }
    const body = { text: this.editor.value.text!.trim(), sourceUrl: this.editor.value.sourceUrl!.trim() };
    const id = this.editing();
    const call = id === NEW
      ? this.api.createFact(this.circuitId(), body)
      : this.api.updateFact(this.circuitId(), id!, body);
    this.run(call, saved => {
      this.facts.update(list => sorted(id === NEW ? [...list, saved] : list.map(f => (f.id === saved.id ? saved : f))));
      this.close();
      this.status.set({ ok: true, text: 'Curiosidade salva.' });
    });
  }

  move(index: number, step: -1 | 1): void {
    const next = moved(this.facts(), index, step);
    if (!next) return;
    const before = this.facts();
    this.facts.set(next);
    this.run(this.api.orderFacts(this.circuitId(), next.map(f => f.id)), list => this.facts.set(sorted(list)),
      () => this.facts.set(before));
  }

  remove(fact: CircuitFact): void {
    this.run(this.api.deleteFact(this.circuitId(), fact.id), () => {
      this.facts.update(list => list.filter(f => f.id !== fact.id));
      this.confirming.set(null);
      this.status.set({ ok: true, text: 'Curiosidade apagada.' });
    });
  }

  suggest(): void {
    this.suggesting.set(true);
    this.status.set(null);
    this.api.suggestFacts(this.circuitId())
      .pipe(finalize(() => this.suggesting.set(false)))
      .subscribe({
        next: found => this.showSuggestions(found),
        error: (err: HttpErrorResponse) => this.fail(err, suggestionError),
      });
  }

  accept(s: FactSuggestion): void {
    this.discard(s);
    this.startNew({ text: s.text, sourceUrl: s.sourceUrl });
  }

  discard(s: FactSuggestion): void {
    this.found.update(f => (f ? { ...f, suggestions: f.suggestions.filter(x => x !== s) } : f));
  }

  submitOnEnter(event: Event): void {
    if ((event.target as HTMLElement).tagName !== 'INPUT') return;
    event.preventDefault();
    if (this.editing()) this.save();
  }

  private open(id: string, fill: CircuitFactRequest): void {
    this.editor.reset({ text: fill.text, sourceUrl: fill.sourceUrl });
    this.confirming.set(null);
    this.editing.set(id);
  }

  private showSuggestions(found: FactSuggestions): void {
    const suggestions = found.suggestions.filter(s => s.text?.trim() && httpsUrl(s.sourceUrl));
    this.found.set({ ...found, suggestions });
    if (!suggestions.length) this.status.set({ ok: false, text: 'O Gemini não achou nada que o artigo confirme.' });
  }

  private run<T>(call: Observable<T>, done: (value: T) => void, undo?: () => void): void {
    this.busy.set(true);
    this.status.set(null);
    call.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: done,
      error: (err: HttpErrorResponse) => {
        undo?.();
        this.fail(err);
      },
    });
  }

  private fail(err: HttpErrorResponse, describe: (err: HttpErrorResponse) => string = apiErrorMessage): void {
    if (err.status !== 401) this.status.set({ ok: false, text: describe(err) });
  }
}

