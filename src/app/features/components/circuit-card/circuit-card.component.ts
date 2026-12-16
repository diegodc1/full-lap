import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CircuitSummary } from '../../../models/circuit.model';
import { circuitPhoto, layoutImageSources } from '../../../utils/circuit-image.utils';
import { circuitPlace, circuitTitle } from '../../../utils/circuit.utils';
import { ImageCreditComponent } from '../../../shared/ui/image-credit/image-credit.component';
import { RemoteImageDirective } from '../../../shared/directives/remote-image.directive';

/** A link to the circuit page: its photo when there is one, else its layout. */
@Component({
  selector: 'app-circuit-card',
  standalone: true,
  imports: [RouterLink, ImageCreditComponent, RemoteImageDirective],
  templateUrl: './circuit-card.component.html',
  styleUrl: './circuit-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CircuitCardComponent {
  readonly circuit = input.required<CircuitSummary>();

  readonly title = computed(() => circuitTitle(this.circuit()));
  readonly place = computed(() => circuitPlace(this.circuit()));
  readonly slug = computed(() => this.circuit().slug?.trim() ?? '');

  private readonly photoFailed = linkedSignal({ source: this.circuit, computation: () => false });
  /** The card is one link, so the credit names the author without a second link inside it. */
  readonly photo = computed(() => {
    const photo = this.photoFailed() ? null : circuitPhoto(this.circuit());
    return photo && { ...photo, authorUrl: null };
  });

  private readonly layoutSources = computed(() => layoutImageSources(this.circuit()));
  private readonly layoutAttempt = linkedSignal({ source: this.layoutSources, computation: () => 0 });
  readonly layout = computed(() => (this.photo() ? null : this.layoutSources()[this.layoutAttempt()] ?? null));

  hidePhoto(): void {
    this.photoFailed.set(true);
  }

  layoutFailed(): void {
    this.layoutAttempt.update(i => i + 1);
  }
}
