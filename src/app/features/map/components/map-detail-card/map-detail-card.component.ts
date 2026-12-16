import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MapCircuit, MapSelection } from '../../../../models/map.model';
import { layoutImageSources } from '../../../../utils/circuit-image.utils';
import { circuitPlace, googleMapsUrl } from '../../../../utils/circuit.utils';
import { formatDateInfo } from '../../../../utils/date.utils';
import { safeHexColor } from '../../../../utils/map-geo.utils';

@Component({
  selector: 'app-map-detail-card',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './map-detail-card.component.html',
  styleUrl: './map-detail-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapDetailCardComponent {
  readonly selection = input.required<MapSelection>();
  readonly closed = output<void>();

  private readonly layoutAttempt = linkedSignal({ source: this.selection, computation: () => 0 });

  readonly circuit = computed(() => {
    const sel = this.selection();
    return sel.kind === 'circuit' ? sel.circuit : null;
  });

  readonly raceDetail = computed(() => {
    const sel = this.selection();
    return sel.kind === 'race' ? sel : null;
  });

  readonly region = computed(() => {
    const sel = this.selection();
    return sel.kind === 'region' ? sel.region : null;
  });

  readonly circuitLayoutUrl = computed(() => {
    const c = this.circuit();
    if (!c) return null;
    const sources = layoutImageSources(c);
    return sources[this.layoutAttempt()] ?? null;
  });

  nextCircuitLayout(): void {
    this.layoutAttempt.update(i => i + 1);
  }

  placeOf(item: { city?: string | null; country?: string | null }): string {
    return circuitPlace(item);
  }

  colorOf(color: string | null | undefined): string {
    return safeHexColor(color);
  }

  dateRangeLabel(start: string, end: string): string {
    const d1 = formatDateInfo(start, 'day');
    const d2 = formatDateInfo(end, 'day');
    const month = formatDateInfo(end, 'monthLong').toLowerCase();
    const year = formatDateInfo(end, 'year');
    if (!d1 || !month || !year) return '';
    return d1 === d2 ? `${d1} de ${month}, ${year}` : `${d1}–${d2} de ${month}, ${year}`;
  }

  externalMapLink(c: Pick<MapCircuit, 'latitude' | 'longitude'>): string | null {
    return googleMapsUrl(c);
  }
}
