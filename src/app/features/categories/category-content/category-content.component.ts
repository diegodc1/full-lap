import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, of } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { RaceEvent } from '../../../models/event.model';
import { EventService } from '../../../services/event.service';
import { formatDateInfo, formatTime } from '../../../utils/date.utils';
import { buildSeasonOptions, currentSeasonYear } from '../season-years';
import { CountryFlagComponent } from '../../../shared/ui/country-flag/country-flag.component';

@Component({
  selector: 'app-category-content',
  standalone: true,
  imports: [CommonModule, RouterModule, CountryFlagComponent],
  templateUrl: './category-content.component.html',
  styleUrl: './category-content.component.scss',
})
export class CategoryContentComponent implements OnChanges {
  @Input() categoryKey: string = '';
  @Output() seasonYearChange = new EventEmitter<number>();

  raceEvents: RaceEvent[] = [];
  filteredRaceEvents: RaceEvent[] = [];
  today: Date = new Date();
  isLoading = true;
  loadError = false;
  showPastRaces = true;
  nextRaceId: string | null = null;
  formatDateInfo = formatDateInfo;
  formatTime = formatTime;
  selectedSeasonYear: number = currentSeasonYear();
  stateOptions = buildSeasonOptions();

  private readonly loadRequests$ = new Subject<{ categoryKey: string; seasonYear: number }>();

  constructor(private eventsService: EventService) {
    this.loadRequests$
      .pipe(
        tap(() => {
          this.isLoading = true;
          this.loadError = false;
          this.showPastRaces = true;
          this.nextRaceId = null;
        }),
        switchMap(({ categoryKey, seasonYear }) =>
          this.eventsService.getAllByCategoryNameAndSeasonYear(categoryKey, seasonYear).pipe(
            catchError(() => {
              this.loadError = true;
              return of<RaceEvent[]>([]);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(events => {
        this.raceEvents = events;
        this.identifyNextRace();
        this.applyFilter();
        this.isLoading = false;
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['categoryKey'] && this.categoryKey) {
      this.requestLoad();
    }
  }

  onSeasonYearChange(): void {
    this.seasonYearChange.emit(this.selectedSeasonYear);
    if (this.categoryKey) {
      this.requestLoad();
    }
  }

  private requestLoad(): void {
    this.loadRequests$.next({ categoryKey: this.categoryKey, seasonYear: this.selectedSeasonYear });
  }

  formatTextCountry(text: string): string {
    return text.toLowerCase();
  }

  isFutureRace(dateFinal: string): boolean {
    const dateAtual = new Date();
    const dateFinalF = new Date(dateFinal.includes('T') ? dateFinal : `${dateFinal}T12:00:00`);
    return dateFinalF < dateAtual;
  }

  identifyNextRace(): void {
    this.nextRaceId = null;
    const currentDate = new Date();
    const futureRaces = this.raceEvents.filter(race => {
      const raceDate = new Date(race.dateFinal.includes('T') ? race.dateFinal : `${race.dateFinal}T12:00:00`);
      return raceDate >= currentDate;
    });

    if (futureRaces.length > 0) {
      futureRaces.sort((a, b) => {
        const dateA = new Date(a.dateFinal.includes('T') ? a.dateFinal : `${a.dateFinal}T12:00:00`);
        const dateB = new Date(b.dateFinal.includes('T') ? b.dateFinal : `${b.dateFinal}T12:00:00`);
        return dateA.getTime() - dateB.getTime();
      });
      this.nextRaceId = futureRaces[0].id;
    }
  }

  selectSeason(year: number): void {
    if (year === this.selectedSeasonYear) return;
    this.selectedSeasonYear = year;
    this.onSeasonYearChange();
  }

  togglePastRaces(): void {
    this.showPastRaces = !this.showPastRaces;
    this.applyFilter();
  }

  applyFilter(): void {
    if (this.showPastRaces) {
      this.filteredRaceEvents = this.raceEvents;
    } else {
      const currentDate = new Date();
      this.filteredRaceEvents = this.raceEvents.filter(race => {
        const raceDate = new Date(race.dateFinal.includes('T') ? race.dateFinal : `${race.dateFinal}T12:00:00`);
        return raceDate >= currentDate;
      });
    }
  }

  isNextRace(raceId: string): boolean {
    return this.nextRaceId === raceId;
  }
}
