import { Component, computed, input, linkedSignal } from '@angular/core';
import { Circuit } from '../../../../models/circuit.model';
import { RouterLink } from '@angular/router';
import { circuitPhoto, layoutCredit, layoutImageSources } from '../../../../utils/circuit-image.utils';
import { circuitPlace, circuitTitle } from '../../../../utils/circuit.utils';
import { httpsUrl, Source } from '../../../../utils/source.utils';
import { SourceCreditComponent } from '../../../../shared/ui/source-credit/source-credit.component';
import { ImageCreditComponent } from '../../../../shared/ui/image-credit/image-credit.component';

interface Stat {
  value: string;
  label: string;
}

const present = (value: unknown): boolean => value != null && String(value).trim() !== '';

const filled = (...parts: unknown[]): string[] => parts.filter(present).map(p => String(p).trim());

const brDate = (iso: string | null | undefined): string | null =>
  iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : null;

function statsOf(c: Circuit): Stat[] {
  const stats = [
    { value: c.qtdCurves, label: 'Curvas' },
    { value: present(c.length) ? `${c.length}km` : null, label: 'Comprimento' },
    { value: c.yearInauguration, label: 'Ano Inauguração' },
  ];
  return stats.filter(s => present(s.value)).map(s => ({ value: String(s.value), label: s.label }));
}

function sourceOf(c: Circuit): Source | null {
  const url = httpsUrl(c.infoSourceUrl);
  const name = c.infoSourceName?.trim();
  return name && url ? { name, url } : null;
}

@Component({
  selector: 'app-circuit-panel',
  standalone: true,
  imports: [RouterLink, SourceCreditComponent, ImageCreditComponent],
  templateUrl: './circuit-panel.component.html',
  styleUrl: './circuit-panel.component.scss',
})
export class CircuitPanelComponent {
  readonly circuit = input.required<Circuit>();
  /** On the circuit's own page the name and photo are already above, and a link to itself is pointless. */
  readonly onCircuitPage = input(false);

  readonly title = computed(() => circuitTitle(this.circuit()));
  readonly pageSlug = computed(() => (this.onCircuitPage() ? null : this.circuit().slug?.trim() || null));

  readonly place = computed(() => circuitPlace(this.circuit()));
  private readonly layoutSources = computed(() => layoutImageSources(this.circuit()));
  private readonly layoutAttempt = linkedSignal({ source: this.layoutSources, computation: () => 0 });
  readonly imageUrl = computed(() => this.layoutSources()[this.layoutAttempt()] ?? null);
  /** The credit belongs to the stored layout, not to the local asset shown when it fails. */
  readonly layoutCredit = computed(() => {
    const src = this.imageUrl();
    return src && src === httpsUrl(this.circuit().layoutImageUrl) ? layoutCredit(this.circuit()) : null;
  });
  private readonly photoFailed = linkedSignal({ source: this.circuit, computation: () => false });
  readonly photo = computed(() => (this.photoFailed() || this.onCircuitPage() ? null : circuitPhoto(this.circuit())));
  readonly stats = computed(() => statsOf(this.circuit()));
  readonly recordTime = computed(() => this.circuit().lapRecordTime?.trim() || null);
  readonly recordDetail = computed(() => {
    const c = this.circuit();
    return filled(c.lapRecordDriver, c.lapRecordYear, c.lapRecordCategory).join(' · ');
  });
  readonly source = computed(() => sourceOf(this.circuit()));
  readonly updatedAt = computed(() => brDate(this.circuit().infoUpdatedAt));
  readonly hasContent = computed(() => !this.onCircuitPage() || !!(this.imageUrl() || this.stats().length
    || this.recordTime() || this.source() || this.updatedAt()));

  layoutFailed(): void {
    this.layoutAttempt.update(i => i + 1);
  }

  hidePhoto(): void {
    this.photoFailed.set(true);
  }
}
