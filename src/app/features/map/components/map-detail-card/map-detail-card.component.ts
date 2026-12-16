import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { MapCircuit, MapSelection } from '../../../../models/map.model';
import { CircuitService } from '../../../../services/circuit.service';
import { ImageCreditComponent } from '../../../../shared/ui/image-credit/image-credit.component';
import { RemoteImageDirective } from '../../../../shared/directives/remote-image.directive';
import { circuitPhoto, layoutImageSources } from '../../../../utils/circuit-image.utils';
import { circuitPlace, googleMapsUrl } from '../../../../utils/circuit.utils';
import { formatDateInfo } from '../../../../utils/date.utils';
import { safeHexColor } from '../../../../utils/map-geo.utils';

const REGION_RACES_PREVIEW_LIMIT = 5;

@Component({
  selector: 'app-map-detail-card',
  standalone: true,
  imports: [RouterLink, RemoteImageDirective, ImageCreditComponent],
  templateUrl: './map-detail-card.component.html',
  styleUrls: ['./map-detail-card.component.scss', './map-detail-card-media.scss', './map-detail-card-dock.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapDetailCardComponent {
  readonly selection = input.required<MapSelection>();
  readonly fullscreen = input(false);
  readonly closed = output<void>();

  private readonly circuits = inject(CircuitService);
  private readonly layoutAttempt = linkedSignal({ source: this.selection, computation: () => 0 });
  readonly showAllRegionRaces = linkedSignal({ source: this.selection, computation: () => false });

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

  readonly visibleRegionRaces = computed(() => {
    const races = this.region()?.races ?? [];
    return this.showAllRegionRaces() ? races : races.slice(0, REGION_RACES_PREVIEW_LIMIT);
  });

  readonly regionRacesHeading = computed(() =>
    this.region()?.racesKind === 'upcoming'
      ? 'Próximas corridas nesta região:'
      : 'Corridas da temporada nesta região:'
  );

  readonly hasMoreRegionRaces = computed(() =>
    !this.showAllRegionRaces() && (this.region()?.races.length ?? 0) > REGION_RACES_PREVIEW_LIMIT
  );

  expandRegionRaces(): void {
    this.showAllRegionRaces.set(true);
  }

  readonly photoLookup = rxResource({
    params: () => this.circuit()?.id,
    stream: ({ params: id }) => this.circuits.getSharedCircuitSummaries().pipe(
      map(list => {
        const found = list.find(c => c.id === id);
        return found ? circuitPhoto(found) : null;
      })
    ),
  });

  private readonly photoFailed = linkedSignal({ source: this.selection, computation: () => false });

  readonly photo = computed(() =>
    !this.photoFailed() && this.photoLookup.hasValue() ? this.photoLookup.value() : null
  );

  hidePhoto(): void {
    this.photoFailed.set(true);
  }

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
    const m1 = formatDateInfo(start, 'monthLong').toLowerCase();
    const y1 = formatDateInfo(start, 'year');
    if (!d1 || !m1 || !y1) return '';

    const d2 = formatDateInfo(end, 'day');
    const m2 = formatDateInfo(end, 'monthLong').toLowerCase();
    const y2 = formatDateInfo(end, 'year');
    if (!d2 || !m2 || !y2 || (d1 === d2 && m1 === m2 && y1 === y2)) {
      return `${d1} de ${m1}, ${y1}`;
    }
    if (y1 === y2 && m1 === m2) return `${d1}–${d2} de ${m2}, ${y2}`;
    if (y1 === y2) return `${d1} de ${m1} – ${d2} de ${m2}, ${y2}`;
    return `${d1} de ${m1}, ${y1} – ${d2} de ${m2}, ${y2}`;
  }

  externalMapLink(c: Pick<MapCircuit, 'latitude' | 'longitude'>): string | null {
    return googleMapsUrl(c);
  }
}
