import { Component, computed, input, linkedSignal } from '@angular/core';
import { Circuit } from '../../../../models/circuit.model';
import { Category } from '../../../../models/category.model';
import { RouterLink } from '@angular/router';
import { circuitPhoto, layoutCredit, layoutImageSources } from '../../../../utils/circuit-image.utils';
import { circuitPlace, circuitTitle, resultsForCategory } from '../../../../utils/circuit.utils';
import { httpsUrl, Source } from '../../../../utils/source.utils';
import { SourceCreditComponent } from '../../../../shared/ui/source-credit/source-credit.component';
import { ImageCreditComponent } from '../../../../shared/ui/image-credit/image-credit.component';
import { LapRecordComponent } from '../../../components/lap-record/lap-record.component';
import { RecentWinnersComponent } from '../../../components/recent-winners/recent-winners.component';
import { RemoteImageDirective } from '../../../../shared/directives/remote-image.directive';

interface Stat {
  value: string;
  unit?: string;
  label: string;
}

const present = (value: unknown): boolean => value != null && String(value).trim() !== '';

const brDate = (iso: string | null | undefined): string | null =>
  iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : null;

function statsOf(c: Circuit): Stat[] {
  const stats = [
    { value: c.qtdCurves, label: 'Curvas' },
    { value: c.length, unit: 'km', label: 'Comprimento' },
    { value: c.yearInauguration, label: 'Inauguração' },
  ];
  return stats.filter(s => present(s.value)).map(s => ({ ...s, value: String(s.value) }));
}

function sourceOf(c: Circuit): Source | null {
  const url = httpsUrl(c.infoSourceUrl);
  const name = c.infoSourceName?.trim();
  return name && url ? { name, url } : null;
}

let nextId = 0;

@Component({
  selector: 'app-circuit-panel',
  standalone: true,
  imports: [RouterLink, SourceCreditComponent, ImageCreditComponent, LapRecordComponent, RecentWinnersComponent, RemoteImageDirective],
  templateUrl: './circuit-panel.component.html',
  styleUrl: './circuit-panel.component.scss',
})
export class CircuitPanelComponent {
  readonly circuit = input.required<Circuit>();
  /** On the circuit's own page the name and photo are already above, and a link to itself is pointless. */
  readonly onCircuitPage = input(false);
  /** The race's category; the panel shows only that category's lap record and winners. */
  readonly category = input<Pick<Category, 'name' | 'categoryShort'> | null | undefined>(null);

  readonly headingId = `circuit-panel-${nextId++}`;
  readonly title = computed(() => circuitTitle(this.circuit()));
  readonly pageSlug = computed(() => (this.onCircuitPage() ? null : this.circuit().slug?.trim() || null));

  readonly place = computed(() => circuitPlace(this.circuit()));
  private readonly layoutSources = computed(() => layoutImageSources(this.circuit()));
  private readonly layoutAttempt = linkedSignal({ source: this.layoutSources, computation: () => 0 });
  readonly imageUrl = computed(() => this.layoutSources()[this.layoutAttempt()] ?? null);
  /** On the race page the white layout image is a mask, so the line takes the theme's text colour. */
  readonly layoutMask = computed(() => (this.imageUrl() ? `url("${this.imageUrl()}")` : null));
  /** The credit belongs to the stored layout, not to the local asset shown when it fails. */
  readonly layoutCredit = computed(() => {
    const src = this.imageUrl();
    return src && src === httpsUrl(this.circuit().layoutImageUrl) ? layoutCredit(this.circuit()) : null;
  });
  private readonly photoFailed = linkedSignal({ source: this.circuit, computation: () => false });
  readonly photo = computed(() => (this.photoFailed() || this.onCircuitPage() ? null : circuitPhoto(this.circuit())));
  readonly stats = computed(() => statsOf(this.circuit()));
  /** On the circuit page the results have their own card, with every category. */
  readonly results = computed(() => (this.onCircuitPage() ? null : resultsForCategory(this.circuit(), this.category())));
  readonly source = computed(() => sourceOf(this.circuit()));
  readonly updatedAt = computed(() => brDate(this.circuit().infoUpdatedAt));
  readonly hasContent = computed(() => !this.onCircuitPage() || !!(this.imageUrl() || this.stats().length
    || this.source() || this.updatedAt()));

  layoutFailed(): void {
    this.layoutAttempt.update(i => i + 1);
  }

  hidePhoto(): void {
    this.photoFailed.set(true);
  }
}
