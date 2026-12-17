import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ImageListUploadComponent } from '../../components/image-list-upload/image-list-upload.component';
import { AdminCategory, CategoryKey, CategoryRequest } from '../../models/admin.model';
import { CATEGORY_TYPES } from '../../models/admin-options';
import { keyChoices } from '../../models/category-keys';
import { AdminApiService } from '../../services/admin-api.service';
import { emptyToNull, fromLines, toLines, urlLines } from '../../models/admin-format';
import { categoryImageUrls } from '../../../../shared/pipes/category-image.pipe';

const HEX = /^#[0-9a-fA-F]{6}$/;
export const MAX_CATEGORY_PHOTOS = 10;

@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [ReactiveFormsModule, InputTextModule, SelectModule, TextareaModule, ToggleSwitchModule, ImageListUploadComponent],
  templateUrl: './category-form.component.html',
  styleUrls: ['../../components/admin-form.scss', './category-form.component.scss'],
})
export class CategoryFormComponent implements OnInit {
  readonly value = input<AdminCategory | null>(null);
  readonly nextOrder = input(1);
  readonly saving = input(false);
  readonly save = output<CategoryRequest>();
  readonly cancel = output<void>();

  private readonly api = inject(AdminApiService);

  readonly keys = signal<CategoryKey[]>([]);
  readonly keysState = signal<'loading' | 'ready' | 'error'>('loading');
  readonly types = CATEGORY_TYPES;
  readonly maxPhotos = MAX_CATEGORY_PHOTOS;

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    categoryShort: ['', Validators.required],
    type: ['CAR', Validators.required],
    country: ['', Validators.maxLength(100)],
    visible: [true],
    imageUrls: [[] as string[]],
    color: ['#5B8CFF', Validators.pattern(HEX)],
    secondaryColor: ['#0B1B3F', Validators.pattern(HEX)],
    displayOrder: [1, [Validators.required, Validators.min(0)]],
    aiEnabled: [true],
    officialUrls: ['', urlLines],
  });

  ngOnInit(): void {
    this.loadKeys();
    const c = this.value();
    if (!c) {
      this.form.patchValue({ displayOrder: this.nextOrder() });
      return;
    }
    this.form.patchValue({
      ...c,
      country: c.country ?? '',
      color: c.color ?? '#5B8CFF',
      secondaryColor: c.secondaryColor ?? '#0B1B3F',
      imageUrls: categoryImageUrls(c),
      officialUrls: toLines(c.officialUrls),
    });
    this.form.controls.categoryShort.disable();
  }

  loadKeys(): void {
    this.keysState.set('loading');
    this.api.categoryKeys().subscribe({
      next: keys => {
        this.keys.set(keyChoices(keys, this.value()?.categoryShort ?? null));
        this.keysState.set('ready');
      },
      error: () => this.keysState.set('error'),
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
      type: v.type as CategoryRequest['type'],
      country: emptyToNull(v.country),
      imageUrl: v.imageUrls[0] ?? null,
      officialUrls: fromLines(v.officialUrls),
    });
  }

  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }
}
