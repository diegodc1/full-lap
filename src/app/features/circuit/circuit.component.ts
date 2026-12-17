import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { Circuit } from '../../models/circuit.model';
import { RaceWeekEventRes } from '../../models/event.model';
import { CircuitService } from '../../services/circuit.service';
import { PrefetchService } from '../../core/prefetch/prefetch.service';
import { circuitKey, circuitUpcomingKey } from './circuit.prefetch';
import { SeoService } from '../../core/services/seo.service';
import * as seoText from '../../core/services/seo-text';
import { circuitPhoto } from '../../utils/circuit-image.utils';
import { circuitPlace, circuitTitle, curiositiesOf, mapUrl } from '../../utils/circuit.utils';
import { formatDateInfo, formatTime } from '../../utils/date.utils';
import { CircuitPanelComponent } from '../race/components/circuit-panel/circuit-panel.component';
import { CardRaceWeekComponent } from '../home/components/card-race-week/card-race-week.component';
import { ImageCreditComponent } from '../../shared/ui/image-credit/image-credit.component';
import { SectionHeaderComponent } from '../../shared/ui/section-header/section-header.component';
import { CircuitResultsComponent } from './components/circuit-results/circuit-results.component';
import { RemoteImageDirective } from '../../shared/directives/remote-image.directive';
import { randomCategoryImageUrl } from '../../shared/pipes/category-image.pipe';

type LoadState = 'loading' | 'ready' | 'not-found' | 'error';

export interface UpcomingRace {
  slug: string;
  name: string;
  category: string;
  categoryKey: string;
  categoryImageUrl: string | null;
  categoryColor: string | null;
  circuit: string;
  country: string;
  flagCode: string;
  day: string;
  month: string;
  weekday: string;
  time: string;
}

/** Races are dated by their main session; without one, by the first day of the event. */
export function upcomingRaceOf(e: RaceWeekEventRes): UpcomingRace | null {
  if (!e.slug?.trim()) return null;
  const raceTime = e.sessions?.find(s => s.sessionType === 'RACE')?.datetime;
  const date = raceTime ?? String(e.dateInitial);
  return {
    slug: e.slug.trim(),
    name: e.name,
    category: e.category?.name ?? '',
    categoryKey: e.category?.categoryShort ?? '',
    categoryImageUrl: randomCategoryImageUrl(e.category),
    categoryColor: e.category?.color ?? null,
    circuit: e.circuitDescription || e.circuitName || '',
    country: e.country ?? '',
    flagCode: e.countryFlagCode ?? '',
    day: formatDateInfo(date, 'day'),
    month: formatDateInfo(date, 'month'),
    weekday: formatDateInfo(date, 'weekday'),
    time: raceTime ? formatTime(raceTime) : '',
  };
}

@Component({
  selector: 'app-circuit',
  standalone: true,
  imports: [
    RouterLink, CircuitPanelComponent, CircuitResultsComponent, CardRaceWeekComponent, ImageCreditComponent, SectionHeaderComponent,
    RemoteImageDirective,
  ],
  templateUrl: './circuit.component.html',
  styleUrl: './circuit.component.scss',
})
export class CircuitComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly circuits = inject(CircuitService);
  private readonly prefetch = inject(PrefetchService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly state = signal<LoadState>('loading');
  readonly circuit = signal<Circuit | null>(null);
  readonly races = signal<UpcomingRace[]>([]);

  private readonly photoFailed = signal(false);

  readonly title = this.fromCircuit(circuitTitle, '');
  readonly place = this.fromCircuit(circuitPlace, '');
  readonly map = this.fromCircuit(mapUrl, null);
  readonly curiosities = this.fromCircuit(curiositiesOf, []);
  readonly photo = computed(() => {
    const c = this.circuit();
    return c && !this.photoFailed() ? circuitPhoto(c) : null;
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(
      map(params => params.get('slug') ?? ''),
      tap(() => this.reset()),
      switchMap(slug => this.circuitOf(slug).pipe(
        catchError(err => this.fail(err)),
        tap(circuit => circuit && this.show(circuit)),
        switchMap(circuit => (circuit?.id ? this.upcoming(slug, circuit.id) : of([]))),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(races => this.races.set(races));
  }

  private fromCircuit<T>(read: (c: Circuit) => T, empty: T) {
    return computed(() => {
      const c = this.circuit();
      return c ? read(c) : empty;
    });
  }

  hidePhoto(): void {
    this.photoFailed.set(true);
  }

  private reset(): void {
    this.state.set('loading');
    this.circuit.set(null);
    this.races.set([]);
    this.photoFailed.set(false);
  }

  private show(circuit: Circuit): void {
    this.circuit.set(circuit);
    this.state.set('ready');
    this.seo.setPage({
      title: seoText.circuitTitle(circuit),
      description: seoText.circuitDescription(circuit),
      path: this.seo.currentPath(),
      image: this.photo()?.src,
    });
  }

  private fail(err: unknown) {
    const notFound = err instanceof HttpErrorResponse && err.status === 404;
    this.state.set(notFound ? 'not-found' : 'error');
    if (notFound) this.seo.setPage({ ...seoText.NOT_FOUND_PAGE, path: this.seo.currentPath(), robots: 'noindex' });
    return of(null);
  }

  private circuitOf(slug: string) {
    return this.prefetch.take(circuitKey(slug), () => this.circuits.getCircuitBySlug(slug));
  }

  private upcoming(slug: string, id: string) {
    return this.prefetch.take(circuitUpcomingKey(slug), () => this.circuits.getUpcomingEvents(id)).pipe(
      map(events => events.map(upcomingRaceOf).filter((r): r is UpcomingRace => r !== null)),
      catchError(() => of([])),
    );
  }
}
