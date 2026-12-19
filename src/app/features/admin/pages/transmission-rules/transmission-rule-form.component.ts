import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputNumberModule } from 'primeng/inputnumber';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { AdminCategory, AdminTransmission, SessionType } from '../../models/admin.model';
import { RULE_SESSION_OPTIONS, TransmissionRule, TransmissionRuleRequest } from '../../models/transmission-rule.model';

const MAX_CHANNELS = 20;

@Component({
  selector: 'app-transmission-rule-form',
  standalone: true,
  imports: [ReactiveFormsModule, InputNumberModule, MultiSelectModule, SelectModule],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label class="field full">
        <span>Categoria</span>
        <p-select [options]="categories()" optionLabel="name" optionValue="id" formControlName="categoryId" placeholder="Escolha"
          [filter]="true" appendTo="body" styleClass="w-100" />
        @if (form.controls.categoryId.invalid && form.controls.categoryId.touched) { <small class="err">Escolha a categoria.</small> }
      </label>
      <label class="field">
        <span>Ano da temporada</span>
        <p-inputnumber formControlName="seasonYear" [useGrouping]="false" [min]="2000" [max]="2100" inputStyleClass="w-100" styleClass="w-100" />
        @if (form.controls.seasonYear.invalid && form.controls.seasonYear.touched) { <small class="err">Informe um ano entre 2000 e 2100.</small> }
      </label>
      <label class="field">
        <span>Tipo de sessão</span>
        <p-select [options]="sessionOptions" optionLabel="label" optionValue="value" formControlName="sessionType" appendTo="body" styleClass="w-100" />
      </label>
      <label class="field full">
        <span>Canais</span>
        <p-multiselect [options]="transmissions()" optionLabel="name" optionValue="id" formControlName="transmissionIds"
          placeholder="Escolha de 1 a 20" display="chip" [filter]="true" appendTo="body" styleClass="w-100" />
        @if (form.controls.transmissionIds.invalid && form.controls.transmissionIds.touched) { <small class="err">Escolha de 1 a 20 canais.</small> }
      </label>
      <p class="hint full">Vale sozinha para as sessões futuras, inclusive as criadas depois. Não mexe nos vínculos que já existem.</p>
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
export class TransmissionRuleFormComponent implements OnInit {
  readonly value = input<TransmissionRule | null>(null);
  readonly categories = input.required<AdminCategory[]>();
  readonly transmissions = input.required<AdminTransmission[]>();
  readonly saving = input(false);
  readonly save = output<TransmissionRuleRequest>();
  readonly cancel = output<void>();

  readonly sessionOptions = RULE_SESSION_OPTIONS;

  readonly form = inject(FormBuilder).nonNullable.group({
    categoryId: ['', Validators.required],
    seasonYear: [new Date().getFullYear() as number | null, [Validators.required, Validators.min(2000), Validators.max(2100)]],
    sessionType: [null as SessionType | null],
    transmissionIds: [[] as string[], [Validators.required, Validators.maxLength(MAX_CHANNELS)]],
  });

  ngOnInit(): void {
    const rule = this.value();
    if (!rule) return;
    this.form.patchValue({
      categoryId: rule.categoryId,
      seasonYear: rule.seasonYear,
      sessionType: rule.sessionType,
      transmissionIds: rule.transmissions.map(t => t.id),
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save.emit({ ...v, seasonYear: v.seasonYear! });
  }
}
