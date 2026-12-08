import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { AdminTransmission, PlatformType, TransmissionRequest } from '../../models/admin.model';
import { PLATFORM_TYPES } from '../../models/admin-options';
import { emptyToNull, webUrlValidator } from '../../models/admin-format';

@Component({
  selector: 'app-transmission-form',
  standalone: true,
  imports: [ReactiveFormsModule, InputTextModule, SelectModule],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label class="field full">
        <span>Nome</span>
        <input pInputText formControlName="name" placeholder="Band" />
        @if (form.controls.name.invalid && form.controls.name.touched) { <small class="err">Informe o nome.</small> }
      </label>
      <label class="field">
        <span>Plataforma</span>
        <p-select [options]="platforms" optionLabel="label" optionValue="value" formControlName="platformType" appendTo="body" styleClass="w-100" />
      </label>
      <label class="field">
        <span>Cor</span>
        <span class="color">
          <input type="color" formControlName="color" aria-label="Escolher cor" />
          <input pInputText formControlName="color" maxlength="7" />
        </span>
        @if (form.controls.color.invalid && form.controls.color.touched) { <small class="err">Use o formato #RRGGBB.</small> }
      </label>
      <label class="field full">
        <span>Endereço</span>
        <input pInputText type="url" formControlName="url" placeholder="https://www.band.uol.com.br/ao-vivo" />
        @if (form.controls.url.invalid && form.controls.url.touched) { <small class="err">Informe um endereço http(s).</small> }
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
export class TransmissionFormComponent implements OnInit {
  readonly value = input<AdminTransmission | null>(null);
  readonly saving = input(false);
  readonly save = output<TransmissionRequest>();
  readonly cancel = output<void>();

  readonly platforms = PLATFORM_TYPES;

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    platformType: ['TV' as PlatformType, Validators.required],
    color: ['#2459D6', Validators.pattern(/^#[0-9a-fA-F]{6}$/)],
    url: ['', webUrlValidator],
  });

  ngOnInit(): void {
    const t = this.value();
    if (t) this.form.patchValue({ ...t, url: t.url ?? '', color: t.color ?? '#2459D6' });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save.emit({ ...v, name: v.name.trim(), url: emptyToNull(v.url) });
  }
}
