import { Component, DestroyRef, forwardRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, FormControl, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { imageSrc } from '../../models/admin-format';
import { RemoteImageDirective } from '../../../../shared/directives/remote-image.directive';
import { ImageUploadComponent } from '../image-upload/image-upload.component';

/** An ordered list of images: uploads new ones, removes and reorders them. The first is the main one. */
@Component({
  selector: 'app-image-list-upload',
  standalone: true,
  imports: [ReactiveFormsModule, RemoteImageDirective, ImageUploadComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ImageListUploadComponent), multi: true }],
  templateUrl: './image-list-upload.component.html',
  styleUrl: './image-list-upload.component.scss',
})
export class ImageListUploadComponent implements ControlValueAccessor {
  readonly label = input('Imagem');
  readonly max = input(10);
  readonly value = signal<string[]>([]);
  readonly disabled = signal(false);
  readonly adder = new FormControl<string | null>(null);
  readonly srcOf = imageSrc;

  private onChange: (value: string[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    this.adder.valueChanges.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(url => this.add(url));
  }

  writeValue(value: string[] | null): void {
    this.value.set(value ?? []);
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  move(index: number, step: -1 | 1): void {
    const urls = [...this.value()];
    [urls[index], urls[index + step]] = [urls[index + step], urls[index]];
    this.update(urls);
  }

  remove(index: number): void {
    this.update(this.value().filter((_, i) => i !== index));
  }

  private add(url: string | null): void {
    if (!url) return;
    this.adder.setValue(null, { emitEvent: false });
    if (this.value().includes(url) || this.value().length >= this.max()) return;
    this.update([...this.value(), url]);
  }

  private update(urls: string[]): void {
    this.value.set(urls);
    this.onChange(urls);
    this.onTouched();
  }
}
