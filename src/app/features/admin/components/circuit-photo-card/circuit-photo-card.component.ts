import { Component, computed, input, output, signal } from '@angular/core';
import { ImageCreditComponent } from '../../../../shared/ui/image-credit/image-credit.component';
import { RemoteImageDirective } from '../../../../shared/directives/remote-image.directive';
import { httpsUrl } from '../../../../utils/source.utils';
import { CircuitPhotoProposal, currentCredit, optionCredit } from '../../models/circuit-photo.model';

/** One circuit: its photo today next to the options found; the admin picks one and saves, discards or asks for others. */
@Component({
  selector: 'app-circuit-photo-card',
  standalone: true,
  imports: [ImageCreditComponent, RemoteImageDirective],
  templateUrl: './circuit-photo-card.component.html',
  styleUrl: './circuit-photo-card.component.scss',
})
export class CircuitPhotoCardComponent {
  readonly proposal = input.required<CircuitPhotoProposal>();
  readonly busy = input(false);

  readonly approve = output<string>();
  readonly discard = output<void>();
  readonly searchOthers = output<void>();

  readonly picked = signal<string | null>(null);

  readonly current = computed(() => this.proposal().currentPhoto);
  readonly currentSrc = computed(() => httpsUrl(this.current()?.url));
  readonly currentCredit = computed(() => {
    const photo = this.current();
    return photo ? currentCredit(photo) : null;
  });
  readonly options = computed(() =>
    this.proposal().options.map(option => ({ ...option, src: httpsUrl(option.imageUrl), credit: optionCredit(option) })));

  pick(fileName: string): void {
    this.picked.set(fileName);
  }

  save(): void {
    const fileName = this.picked();
    if (fileName) this.approve.emit(fileName);
  }

  askOthers(): void {
    this.picked.set(null);
    this.searchOthers.emit();
  }
}
