import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { AdminSession, Ref, SessionRequest, SessionType } from '../../models/admin.model';
import { SESSION_TYPES } from '../../models/admin-options';
import { emptyToNull, fromLocalInput, toLocalInput } from '../../models/admin-format';

@Component({
  selector: 'app-session-form',
  standalone: true,
  imports: [ReactiveFormsModule, InputTextModule, MultiSelectModule, SelectModule, TextareaModule],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label class="field full">
        <span>Nome</span>
        <input pInputText formControlName="name" placeholder="Corrida" />
        @if (form.controls.name.invalid && form.controls.name.touched) { <small class="err">Informe o nome.</small> }
      </label>
      <label class="field">
        <span>Tipo</span>
        <p-select [options]="types" optionLabel="label" optionValue="value" formControlName="sessionType" appendTo="body" styleClass="w-100" />
      </label>
      <label class="field">
        <span>Data e hora (Brasília)</span>
        <input pInputText type="datetime-local" formControlName="datetime" />
        @if (form.controls.datetime.invalid && form.controls.datetime.touched) { <small class="err">Informe data e hora.</small> }
      </label>
      <label class="field full">
        <span>Transmissões</span>
        <p-multiselect [options]="transmissions()" optionLabel="name" optionValue="id" formControlName="transmissionIds"
          placeholder="Nenhuma" display="chip" appendTo="body" styleClass="w-100" />
      </label>
      <label class="field full">
        <span>Descrição</span>
        <textarea pTextarea formControlName="description" rows="2"></textarea>
      </label>
      <div class="foot">
        <button type="button" class="cancel" (click)="cancel.emit()">Cancelar</button>
        <button type="submit" class="submit" [disabled]="saving()">
          <i [class]="saving() ? 'pi pi-spin pi-spinner' : 'pi pi-check'" aria-hidden="true"></i>Salvar
        </button>
      </div>
    </form>
  `,
  styleUrl: '../../components/admin-form.scss',
})
export class SessionFormComponent implements OnInit {
  readonly value = input<AdminSession | null>(null);
  readonly eventId = input.required<string>();
  readonly transmissions = input.required<Ref[]>();
  readonly saving = input(false);
  readonly save = output<SessionRequest>();
  readonly cancel = output<void>();

  readonly types = SESSION_TYPES;

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    sessionType: ['RACE' as SessionType, Validators.required],
    datetime: ['', Validators.required],
    transmissionIds: [[] as string[]],
    description: [''],
  });

  ngOnInit(): void {
    const s = this.value();
    if (!s) return;
    this.form.patchValue({
      name: s.name,
      sessionType: s.sessionType,
      datetime: toLocalInput(s.datetime),
      transmissionIds: (s.transmissions ?? []).map(t => t.id),
      description: s.description ?? '',
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save.emit({
      ...v,
      name: v.name.trim(),
      datetime: fromLocalInput(v.datetime),
      description: emptyToNull(v.description),
      eventId: this.eventId(),
    });
  }
}
