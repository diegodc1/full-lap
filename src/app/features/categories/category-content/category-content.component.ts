import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { Subject, of } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { RaceEvent } from '../../../models/event.model';
import { EventService } from '../../../services/event.service';
import { formatDateInfo } from '../../../utils/date.utils';
import { buildSeasonOptions, currentSeasonYear } from '../season-years';
import { CountryFlagComponent } from '../../../shared/ui/country-flag/country-flag.component';

/** A race of the list with its dates already formatted, so a change check never formats again. */
interface RaceRow {
  race: RaceEvent;
  day: string;
  month: string;
  weekday: string;
  period: string;
  done: boolean;
  next: boolean;
}

@Component({
  selector: 'app-category-content',
  standalone: true,
  imports: [RouterModule, CountryFlagComponent],
  templateUrl: './category-content.component.html',
  styleUrl: './category-content.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryContentComponent implements OnChanges {
  @Input() categoryKey: string = '';
  @Output() seasonYearChange = new EventEmitter<number>();

  readonly stateOptions = buildSeasonOptions();
  readonly selectedSeasonYear = signal(currentSeasonYear());
  readonly isLoading = signal(true);
  readonly loadError = signal(false);
  readonly showPastRaces = signal(true);

  private readonly rows = signal<RaceRow[]>([]);
  readonly hasRaces = computed(() => this.rows().length > 0);
  readonly shownRows = computed(() => (this.showPastRaces() ? this.rows() : this.rows().filter(row => !row.done)));

  private readonly loadRequests$ = new Subject<{ categoryKey: string; seasonYear: number }>();

  constructor(private eventsService: EventService) {
    this.loadRequests$
      .pipe(
        tap(() => {
          this.isLoading.set(true);
          this.loadError.set(false);
          this.showPastRaces.set(true);
        }),
        switchMap(({ categoryKey, seasonYear }) =>
          this.eventsService.getAllByCategoryNameAndSeasonYear(categoryKey, seasonYear).pipe(
            catchError(() => {
              this.loadError.set(true);
              return of<RaceEvent[]>([]);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(events => {
        this.rows.set(raceRows(events));
        this.isLoading.set(false);
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['categoryKey'] && this.categoryKey) {
      this.requestLoad();
    }
  }

  selectSeason(year: number): void {
    if (year === this.selectedSeasonYear()) return;
    this.selectedSeasonYear.set(year);
    this.seasonYearChange.emit(year);
    if (this.categoryKey) {
      this.requestLoad();
    }
  }

  togglePastRaces(): void {
    this.showPastRaces.update(show => !show);
  }

  private requestLoad(): void {
    this.loadRequests$.next({ categoryKey: this.categoryKey, seasonYear: this.selectedSeasonYear() });
  }
}

function raceRows(events: RaceEvent[], now = new Date()): RaceRow[] {
  const nextId = nextRaceId(events, now);
  return events.map(race => ({
    race,
    day: formatDateInfo(race.dateFinal, 'day'),
    month: formatDateInfo(race.dateFinal, 'month'),
    weekday: formatDateInfo(race.dateFinal, 'weekday'),
    period: `${formatDateInfo(race.dateInitial, 'dayMonthLong')} a ${formatDateInfo(race.dateFinal, 'dayMonthLong')}`,
    done: raceDate(race) < now,
    next: race.id === nextId,
  }));
}

function nextRaceId(events: RaceEvent[], now: Date): string | null {
  const upcoming = events.filter(race => raceDate(race) >= now);
  upcoming.sort((a, b) => raceDate(a).getTime() - raceDate(b).getTime());
  return upcoming[0]?.id ?? null;
}

const raceDate = (race: RaceEvent) =>
  new Date(race.dateFinal.includes('T') ? race.dateFinal : `${race.dateFinal}T12:00:00`);
