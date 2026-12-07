import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ImageUploadComponent } from '../../components/image-upload/image-upload.component';
import { AdminCircuit, CircuitRequest } from '../../models/admin.model';
import { emptyToNull } from '../../models/admin-format';

@Component({
  selector: 'app-circuit-form',
  standalone: true,
  imports: [ReactiveFormsModule, InputTextModule, TextareaModule, ImageUploadComponent],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label class="field full">
        <span>Nome</span>
        <input pInputText formControlName="name" placeholder="Autódromo José Carlos Pace" />
        @if (form.controls.name.invalid && form.controls.name.touched) { <small class="err">Informe o nome.</small> }
      </label>
      <label class="field">
        <span>País</span>
        <input pInputText formControlName="country" placeholder="Brasil" />
      </label>
      <label class="field">
        <span>Extensão (km)</span>
        <input pInputText type="number" step="0.001" min="0" formControlName="length" />
      </label>
      <label class="field">
        <span>Curvas</span>
        <input pInputText type="number" min="1" max="200" formControlName="qtdCurves" />
      </label>
      <label class="field">
        <span>Inauguração (ano)</span>
        <input pInputText type="number" min="1900" max="2100" formControlName="yearInauguration" />
      </label>
      <div class="field full">
        <span>Imagem do traçado</span>
        <app-image-upload formControlName="pathImage" label="Imagem do traçado" />
      </div>
      <label class="field full">
        <span>Descrição</span>
        <textarea pTextarea formControlName="description" rows="3"></textarea>
      </label>
      @if (form.invalid && form.touched) { <small class="err full">Confira os números: extensão positiva, 1 a 200 curvas, ano entre 1900 e 2100.</small> }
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
export class CircuitFormComponent implements OnInit {
  readonly value = input<AdminCircuit | null>(null);
  readonly saving = input(false);
  readonly save = output<CircuitRequest>();
  readonly cancel = output<void>();

  readonly form = inject(FormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    country: [''],
    length: [null as number | null, Validators.min(0.001)],
    qtdCurves: [null as number | null, [Validators.min(1), Validators.max(200)]],
    yearInauguration: [null as number | null, [Validators.min(1900), Validators.max(2100)]],
    pathImage: [null as string | null],
    description: [''],
  });

  ngOnInit(): void {
    const c = this.value();
    if (c) this.form.patchValue(c);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save.emit({
      name: (v.name ?? '').trim(),
      country: emptyToNull(v.country),
      length: v.length,
      qtdCurves: v.qtdCurves,
      yearInauguration: v.yearInauguration,
      pathImage: v.pathImage,
      description: emptyToNull(v.description),
    });
  }
}
