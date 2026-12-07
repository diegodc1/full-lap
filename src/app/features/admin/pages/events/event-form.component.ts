import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { AdminEvent, AdminSeason, EventRequest, Ref } from '../../models/admin.model';
import { emptyToNull, fromLines, toLines, urlLines } from '../../models/admin-format';

/** The last day cannot come before the first. */
function datesInOrder(group: AbstractControl): ValidationErrors | null {
  const { dateInitial, dateFinal } = group.value as { dateInitial: string; dateFinal: string };
  return dateInitial && dateFinal && dateFinal < dateInitial ? { datesInOrder: true } : null;
}

@Component({
  selector: 'app-event-form',
  standalone: true,
  imports: [ReactiveFormsModule, InputTextModule, SelectModule, TextareaModule],
  templateUrl: './event-form.component.html',
  styleUrl: '../../components/admin-form.scss',
})
export class EventFormComponent implements OnInit {
  readonly value = input<AdminEvent | null>(null);
  readonly categories = input.required<Ref[]>();
  readonly seasons = input.required<AdminSeason[]>();
  readonly circuits = input.required<Ref[]>();
  readonly categoryId = input<string | null>(null);
  readonly saving = input(false);
  readonly save = output<EventRequest>();
  readonly cancel = output<void>();

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      name: ['', [Validators.required, Validators.maxLength(200)]],
      categoryId: ['', Validators.required],
      seasonId: ['', Validators.required],
      circuitId: [null as string | null],
      dateInitial: ['', Validators.required],
      dateFinal: ['', Validators.required],
      city: [''],
      country: [''],
      countryFlagCode: ['', Validators.maxLength(16)],
      description: [''],
      curiosity: ['', Validators.maxLength(700)],
      youtubeVideoUrls: ['', urlLines],
    },
    { validators: datesInOrder }
  );

  private readonly chosenCategory = toSignal(this.form.controls.categoryId.valueChanges, { initialValue: '' });
  readonly categorySeasons = computed(() => this.seasons().filter(s => s.category?.id === this.chosenCategory()));

  ngOnInit(): void {
    const e = this.value();
    if (!e) {
      this.form.patchValue({ categoryId: this.categoryId() ?? '' });
      return;
    }
    this.form.patchValue({
      ...e,
      categoryId: e.category?.id ?? '',
      seasonId: e.season?.id ?? '',
      circuitId: e.circuit?.id ?? null,
      city: e.city ?? '',
      country: e.country ?? '',
      countryFlagCode: e.countryFlagCode ?? '',
      description: e.description ?? '',
      curiosity: e.curiosity ?? '',
      youtubeVideoUrls: toLines(e.youtubeVideoUrls),
    });
  }

  categoryChanged(): void {
    this.form.controls.seasonId.setValue('');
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
      city: emptyToNull(v.city),
      country: emptyToNull(v.country),
      countryFlagCode: emptyToNull(v.countryFlagCode),
      description: emptyToNull(v.description),
      curiosity: emptyToNull(v.curiosity),
      youtubeVideoUrls: fromLines(v.youtubeVideoUrls),
    });
  }

  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }
}
