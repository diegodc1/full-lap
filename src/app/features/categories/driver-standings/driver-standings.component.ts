import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Observable, Subject, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { Category } from '../../../models/category.model';
import { Season } from '../../../models/season.model';
import { StandingDrivers } from '../../../models/standing-drivers.model';
import { CategoryService } from '../../../services/category.service';
import { SeasonService } from '../../../services/season.service';
import { StandingDriversService } from '../../../services/standing-drivers.service';
import { currentSeasonYear } from '../season-years';

export interface DriverStanding {
  position: number;
  driverName: string;
  teamName?: string;
  points: number;
}

interface StandingsState {
  standings: DriverStanding[];
  error: string;
}

@Component({
  selector: 'app-driver-standings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './driver-standings.component.html',
  styleUrl: './driver-standings.component.scss',
})
export class DriverStandingsComponent implements OnInit, OnChanges {
  @Input() categoryKey: string = '';
  @Input() seasonYear: number = currentSeasonYear();

  driverStandings: DriverStanding[] = [];
  isLoading = false;
  errorMessage = '';

  private readonly loadRequests$ = new Subject<{ categoryKey: string; seasonYear: number }>();

  constructor(
    private standingDriversService: StandingDriversService,
    private categoryService: CategoryService,
    private seasonService: SeasonService,
  ) {
    this.loadRequests$
      .pipe(
        tap(({ categoryKey }) => {
          this.errorMessage = '';
          if (!categoryKey) {
            this.driverStandings = [];
            this.isLoading = false;
            return;
          }
          this.isLoading = true;
        }),
        switchMap(({ categoryKey, seasonYear }) => {
          if (!categoryKey) {
            return of<StandingsState>({ standings: [], error: '' });
          }
          return this.resolveStandings(categoryKey, seasonYear);
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ standings, error }) => {
        this.driverStandings = standings;
        this.errorMessage = error;
        this.isLoading = false;
      });
  }

  ngOnInit(): void {
    this.requestLoad();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      (changes['categoryKey'] && !changes['categoryKey'].firstChange) ||
      (changes['seasonYear'] && !changes['seasonYear'].firstChange)
    ) {
      this.requestLoad();
    }
  }

  private requestLoad(): void {
    this.loadRequests$.next({ categoryKey: this.categoryKey, seasonYear: this.seasonYear });
  }

  private resolveStandings(categoryKey: string, seasonYear: number): Observable<StandingsState> {
    return this.categoryService.getAllCategories().pipe(
      switchMap(categories => {
        const category = findCategory(categories, categoryKey);
        if (!category) {
          return of<StandingsState>({ standings: [], error: 'Categoria não encontrada' });
        }
        return this.findSeason(category.id, seasonYear).pipe(
          switchMap(season => {
            if (!season) {
              return of<StandingsState>({ standings: [], error: '' });
            }
            return this.standingDriversService.getByCategoryAndSeason(category.id, season.id).pipe(
              map(standings => ({ standings: this.mapStandingsToDriverStanding(standings), error: '' })),
              catchError(error => of<StandingsState>({ standings: [], error: error?.message || 'Erro ao carregar classificação' })),
            );
          }),
        );
      }),
      catchError(() => of<StandingsState>({ standings: [], error: 'Erro ao carregar categorias' })),
    );
  }

  private findSeason(categoryId: string, seasonYear: number): Observable<Season | null> {
    return this.seasonService.getAllSeasons().pipe(
      map(seasons => seasons.find(s => s.year === seasonYear && s.category?.id === categoryId) ?? null),
      catchError(() =>
        seasonYear === currentSeasonYear()
          ? this.seasonService.getCurrentSeasonByCategoryId(categoryId).pipe(catchError(() => of(null)))
          : of(null),
      ),
    );
  }

  private mapStandingsToDriverStanding(standings: StandingDrivers[]): DriverStanding[] {
    return standings.map(standing => ({
      position: standing.position,
      driverName: standing.driverName,
      teamName: standing.teamName,
      points: standing.points,
    }));
  }
}

function findCategory(categories: Category[], key: string): Category | undefined {
  return categories.find(
    cat => cat.name === key || cat.categoryShort === key || cat.name.toUpperCase().replace(/\s+/g, '') === key,
  );
}
