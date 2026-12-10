import { Component, computed, input } from '@angular/core';
import { RacePlacing, RaceResult } from '../../../../models/event.model';
import { Source, webUrl } from '../../../../utils/source.utils';
import { SourceCreditComponent } from '../../../../shared/ui/source-credit/source-credit.component';

interface Stat {
  label: string;
  value: string;
  detail?: string;
}

function statsOf(r: RaceResult): Stat[] {
  const stats: (Stat | null)[] = [
    r.pole?.driver ? { label: 'Pole position', value: r.pole.driver, detail: r.pole.team } : null,
    r.fastestLap?.driver ? { label: 'Volta mais rápida', value: r.fastestLap.driver, detail: r.fastestLap.time } : null,
    r.laps ? { label: 'Voltas', value: String(r.laps) } : null,
    r.winnerTime ? { label: 'Tempo total', value: r.winnerTime } : null,
  ];
  return stats.filter((s): s is Stat => s !== null);
}

@Component({
  selector: 'app-race-result',
  standalone: true,
  imports: [SourceCreditComponent],
  templateUrl: './race-result.component.html',
  styleUrl: './race-result.component.scss',
})
export class RaceResultComponent {
  readonly result = input.required<RaceResult>();

  readonly winner = computed(() => this.result().winner ?? null);
  readonly runnersUp = computed<RacePlacing[]>(() =>
    (this.result().podium ?? []).filter(p => p.position > 1 && p.driver));
  readonly stats = computed(() => statsOf(this.result()));
  readonly sourceLink = computed<Source | null>(() => {
    const source = this.result().source;
    const url = webUrl(source?.url);
    return url ? { name: source?.name?.trim() || url.hostname, url: url.href } : null;
  });
  readonly sourceName = computed(() => this.sourceLink() ? null : this.result().source?.name?.trim() || null);
}
