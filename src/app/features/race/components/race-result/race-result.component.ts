import { Component, computed, input } from '@angular/core';
import { RacePlacing, RaceResult } from '../../../../models/event.model';
import { Source, webUrl } from '../../../../utils/source.utils';
import { safeHexColor } from '../../../../utils/map-geo.utils';
import { SourceCreditComponent } from '../../../../shared/ui/source-credit/source-credit.component';

interface Stat {
  label: string;
  value: string;
  detail?: string;
}

interface DriverName {
  first: string;
  last: string;
}

function fastestLapStat(lap: RaceResult['fastestLap']): Stat | null {
  if (!lap?.driver) return null;
  const label = 'Volta mais rápida';
  return lap.time ? { label, value: lap.time, detail: lap.driver } : { label, value: lap.driver };
}

function statsOf(r: RaceResult): Stat[] {
  const stats: (Stat | null)[] = [
    r.pole?.driver ? { label: 'Pole position', value: r.pole.driver, detail: r.pole.team } : null,
    fastestLapStat(r.fastestLap),
    r.laps ? { label: 'Voltas', value: String(r.laps) } : null,
    r.winnerTime ? { label: 'Tempo total', value: r.winnerTime } : null,
  ];
  return stats.filter((s): s is Stat => s !== null);
}

// Sufixos como "Jr." ficam com o sobrenome.
export function splitDriverName(driver: string): DriverName {
  const words = driver.trim().split(/\s+/);
  const lastCount = words.length > 2 && words[words.length - 1].endsWith('.') ? 2 : 1;
  return { first: words.slice(0, -lastCount).join(' '), last: words.slice(-lastCount).join(' ') };
}

@Component({
  selector: 'app-race-result',
  standalone: true,
  imports: [SourceCreditComponent],
  host: { '[style.--category-color]': 'categoryColor()' },
  templateUrl: './race-result.component.html',
  styleUrl: './race-result.component.scss',
})
export class RaceResultComponent {
  readonly result = input.required<RaceResult>();
  readonly color = input<string | null | undefined>(null);

  readonly categoryColor = computed(() => (this.color() ? safeHexColor(this.color()) : null));
  readonly winner = computed(() => this.result().winner ?? null);
  readonly winnerName = computed(() => splitDriverName(this.winner()?.driver ?? ''));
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
