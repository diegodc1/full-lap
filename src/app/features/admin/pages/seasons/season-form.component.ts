import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { AdminSeason, Ref, SeasonRequest } from '../../models/admin.model';

@Component({
  selector: 'app-season-form',
  standalone: true,
  imports: [ReactiveFormsModule, InputTextModule, SelectModule],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label class="field full">
        <span>Nome</span>
        <input pInputText formControlName="name" placeholder="Temporada 2027" />
        @if (form.controls.name.invalid && form.controls.name.touched) { <small class="err">Informe o nome.</small> }
      </label>
      <label class="field">
        <span>Categoria</span>
        <p-select [options]="categories()" optionLabel="name" optionValue="id" formControlName="categoryId"
          placeholder="Escolha" [filter]="true" appendTo="body" styleClass="w-100" />
        @if (form.controls.categoryId.invalid && form.controls.categoryId.touched) { <small class="err">Escolha a categoria.</small> }
      </label>
      <label class="field">
        <span>Ano</span>
        <input pInputText type="number" min="1950" max="2100" formControlName="year" />
        @if (form.controls.year.invalid && form.controls.year.touched) { <small class="err">Ano entre 1950 e 2100.</small> }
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
export class SeasonFormComponent implements OnInit {
  readonly value = input<AdminSeason | null>(null);
  readonly categories = input.required<Ref[]>();
  readonly categoryId = input<string | null>(null);
  readonly saving = input(false);
  readonly save = output<SeasonRequest>();
  readonly cancel = output<void>();

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    categoryId: ['', Validators.required],
    year: [new Date().getFullYear() + 1, [Validators.required, Validators.min(1950), Validators.max(2100)]],
  });

  ngOnInit(): void {
    const s = this.value();
    if (s) this.form.patchValue({ name: s.name, year: s.year, categoryId: s.category?.id ?? '' });
    else this.form.patchValue({ categoryId: this.categoryId() ?? '' });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save.emit({ ...v, name: v.name.trim() });
  }
}
