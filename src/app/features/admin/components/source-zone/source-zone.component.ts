import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { SessionSnapshot, SourceZone } from '../../models/import.model';
import { previewRows, zoneLabel, zoneOptions } from '../../models/source-zone';

/** The zone the source shows its times in; when it is not confirmed, a picker and the sessions it would save. */
@Component({
  selector: 'app-source-zone',
  standalone: true,
  imports: [FormsModule, SelectModule],
  templateUrl: './source-zone.component.html',
  styleUrl: './source-zone.component.scss',
})
export class SourceZoneComponent {
  readonly zone = input.required<SourceZone>();
  readonly sessions = input<SessionSnapshot[]>([]);
  readonly selected = input<string | null>(null);
  readonly disabled = input(false);
  readonly pick = output<string>();

  readonly uncertain = computed(() => this.zone().certainty === 'UNCERTAIN');
  readonly current = computed(() => this.selected() ?? this.zone().id);
  readonly options = computed(() => zoneOptions(this.zone()));
  readonly label = computed(() => zoneLabel(this.zone().id));
  readonly rows = computed(() => {
    const id = this.current();
    return id ? previewRows(this.sessions(), id) : [];
  });
}
