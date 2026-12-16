import { Component, computed, forwardRef, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { finalize, Observable } from 'rxjs';
import { apiErrorMessage, imageSrc } from '../../models/admin-format';
import { AdminApiService } from '../../services/admin-api.service';
import { RemoteImageDirective } from '../../../../shared/directives/remote-image.directive';

const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export type ImageUploader = (file: File) => Observable<{ url: string | null }>;

/** Picks an image, sends it to the API and keeps the address it returns as the field's value. */
@Component({
  selector: 'app-image-upload',
  standalone: true,
  imports: [RemoteImageDirective],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ImageUploadComponent), multi: true }],
  template: `
    <div class="upload">
      <div class="preview" [class.empty]="!src()" [class.dark]="dark()">
        @if (src(); as s) {
          <img [appRemoteImage]="s" [alt]="label()" sizes="160px" />
        } @else {
          <i class="pi pi-image" aria-hidden="true"></i>
        }
      </div>
      <div class="side">
        <label class="pick" [class.busy]="uploading()" [class.blocked]="blocked()">
          <i [class]="uploading() ? 'pi pi-spin pi-spinner' : 'pi pi-upload'" aria-hidden="true"></i>
          {{ uploading() ? 'Enviando…' : src() ? 'Trocar imagem' : 'Enviar imagem' }}
          <input type="file" [accept]="accept" [disabled]="uploading() || disabled() || !!blocked()" (change)="pick($event)" />
        </label>
        @if (src() && !uploading()) {
          <button type="button" class="clear" (click)="set(null)">Remover</button>
        }
        <small>{{ blocked() || 'PNG, JPEG ou WEBP até 5 MB.' }}</small>
        @if (error()) {
          <small class="error" role="alert">{{ error() }}</small>
        }
      </div>
    </div>
  `,
  styleUrl: './image-upload.component.scss',
})
export class ImageUploadComponent implements ControlValueAccessor {
  private readonly api = inject(AdminApiService);

  readonly label = input('Imagem');
  readonly srcOf = input<(value: string | null) => string | null>(imageSrc);
  readonly uploader = input<ImageUploader | null>(null);
  /** Why the image cannot be sent yet; empty when it can. */
  readonly blocked = input('');
  /** For white drawings such as circuit layouts, shown whole on a dark background. */
  readonly dark = input(false);
  readonly value = signal<string | null>(null);
  readonly uploading = signal(false);
  readonly disabled = signal(false);
  readonly error = signal('');
  readonly src = computed(() => this.srcOf()(this.value()));
  readonly accept = ACCEPTED.join(',');

  private onChange: (value: string | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: string | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  pick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const problem = checkFile(file);
    if (problem) {
      this.error.set(problem);
      return;
    }
    this.upload(file);
  }

  set(value: string | null): void {
    this.value.set(value);
    this.onChange(value);
    this.onTouched();
  }

  private upload(file: File): void {
    this.error.set('');
    this.uploading.set(true);
    const send = this.uploader() ?? (f => this.api.uploadImage(f));
    send(file)
      .pipe(finalize(() => this.uploading.set(false)))
      .subscribe({
        next: res => this.set(res.url),
        error: (err: HttpErrorResponse) => this.error.set(apiErrorMessage(err)),
      });
  }
}

export function checkFile(file: Pick<File, 'type' | 'size'>): string {
  if (!ACCEPTED.includes(file.type)) return 'Envie uma imagem PNG, JPEG ou WEBP.';
  if (file.size > MAX_BYTES) return 'A imagem passa de 5 MB.';
  return '';
}
