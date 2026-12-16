import { computed, Directive, input, linkedSignal, output } from '@angular/core';
import { responsiveImage } from '../../utils/remote-image.utils';

/**
 * Shows a remote image at the size the screen needs. If the resized copy fails (local server,
 * optimizer quota), it falls back to the original once; `failed` fires only when that fails too.
 */
@Directive({
  selector: 'img[appRemoteImage]',
  standalone: true,
  host: {
    decoding: 'async',
    '[attr.src]': 'source().src',
    '[attr.srcset]': 'source().srcset',
    '(error)': 'onError()',
  },
})
export class RemoteImageDirective {
  readonly appRemoteImage = input.required<string>();
  readonly failed = output<void>();

  private readonly useOriginal = linkedSignal({ source: this.appRemoteImage, computation: () => false });
  protected readonly source = computed(() => {
    const src = this.appRemoteImage();
    return (!this.useOriginal() && responsiveImage(src)) || { src, srcset: null };
  });

  onError(): void {
    if (this.source().srcset) this.useOriginal.set(true);
    else this.failed.emit();
  }
}
