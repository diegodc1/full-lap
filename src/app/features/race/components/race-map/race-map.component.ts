import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MapPinItem } from '../../../../models/map.model';
import { FlMapComponent } from '../../../../shared/ui/fl-map/fl-map.component';
import { googleMapsUrl, hasValidCoordinates } from '../../../../utils/circuit.utils';
import { safeHexColor } from '../../../../utils/map-geo.utils';

@Component({
  selector: 'app-race-map',
  standalone: true,
  imports: [FlMapComponent],
  templateUrl: './race-map.component.html',
  styleUrl: './race-map.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.fill]': 'fill()' },
})
export class RaceMapComponent {
  readonly latitude = input<number | null | undefined>(null);
  readonly longitude = input<number | null | undefined>(null);
  readonly title = input<string>('Local da corrida');
  readonly place = input<string>('');
  readonly categoryColor = input<string | null | undefined>(null);
  readonly approximate = input<boolean>(false);
  readonly fill = input<boolean>(false);

  readonly hasCoords = computed(() => hasValidCoordinates(this.latitude(), this.longitude()));

  readonly center = computed<[number, number]>(() => [
    Number(this.longitude() ?? 0),
    Number(this.latitude() ?? 0),
  ]);

  readonly mapsUrl = computed(() =>
    googleMapsUrl({ latitude: this.latitude(), longitude: this.longitude() })
  );

  readonly pins = computed<readonly MapPinItem[]>(() => {
    if (!this.hasCoords()) return [];
    return [
      {
        id: 'race-location',
        kind: 'race',
        title: this.title(),
        subtitle: this.place() || null,
        latitude: Number(this.latitude()),
        longitude: Number(this.longitude()),
        color: safeHexColor(this.categoryColor()),
        approximate: this.approximate(),
      },
    ];
  });
}
