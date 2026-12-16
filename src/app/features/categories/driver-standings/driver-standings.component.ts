import { ChangeDetectionStrategy, Component, Input, OnChanges, OnInit, SimpleChanges, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, concat, forkJoin, of } from 'rxjs';
import { catchError, map, startWith, switchMap } from 'rxjs/operators';
import { Category } from '../../../models/category.model';
import { Season } from '../../../models/season.model';
import { StandingTable } from '../../../models/standing-entry.model';
import { CategoryService } from '../../../services/category.service';
import { SeasonService } from '../../../services/season.service';
import { StandingDriversService } from '../../../services/standing-drivers.service';
import { StandingEntriesService } from '../../../services/standing-entries.service';
import { SourceCreditComponent } from '../../../shared/ui/source-credit/source-credit.component';
import { currentSeasonYear } from '../season-years';
import {
  EMPTY_TABLE, StandingTab, TAB_LABELS, Table, Tables, driversTable, emptyTables, entriesTable, visibleTabs,
} from './standing-tables';

interface StandingsState {
  tables: Tables;
  error: string;
  loading: boolean;
}

const noStandings = (error = ''): StandingsState => ({ tables: emptyTables(), error, loading: false });
const LOADING: StandingsState = { ...noStandings(), loading: true };

/** Drivers standings of the category's season, with teams and manufacturers tabs when the category has them. */
@Component({
  selector: 'app-driver-standings',
  standalone: true,
  imports: [SourceCreditComponent],
  templateUrl: './driver-standings.component.html',
  styleUrl: './driver-standings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DriverStandingsComponent implements OnInit, OnChanges {
  @Input() categoryKey: string = '';
  @Input() seasonYear: number = currentSeasonYear();

  readonly labels = TAB_LABELS;
  private readonly state = signal<StandingsState>(noStandings());
  private readonly chosen = signal<StandingTab>('drivers');

  readonly tables = computed(() => this.state().tables);
  readonly isLoading = computed(() => this.state().loading);
  readonly errorMessage = computed(() => this.state().error);
  readonly tabs = computed(() => visibleTabs(this.tables()));
  readonly selected = computed(() => (this.tabs().includes(this.chosen()) ? this.chosen() : 'drivers'));
  readonly current = computed<Table>(() => this.tables()[this.selected()]);

  private readonly loadRequests$ = new Subject<{ categoryKey: string; seasonYear: number }>();

  constructor(
    private standingDriversService: StandingDriversService,
    private standingEntriesService: StandingEntriesService,
    private categoryService: CategoryService,
    private seasonService: SeasonService,
  ) {
    this.loadRequests$
      .pipe(
        switchMap(({ categoryKey, seasonYear }) =>
          categoryKey ? this.resolveStandings(categoryKey, seasonYear).pipe(startWith(LOADING)) : of(noStandings()),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(state => this.state.set(state));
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

  select(tab: StandingTab): void {
    this.chosen.set(tab);
  }

  private requestLoad(): void {
    this.chosen.set('drivers');
    this.loadRequests$.next({ categoryKey: this.categoryKey, seasonYear: this.seasonYear });
  }

  /** Categories and seasons do not depend on each other, so both are asked at once. */
  private resolveStandings(categoryKey: string, seasonYear: number): Observable<StandingsState> {
    return forkJoin({ categories: this.categoryService.getAllCategories(), seasons: this.allSeasons() }).pipe(
      switchMap(({ categories, seasons }) => {
        const category = findCategory(categories, categoryKey);
        if (!category) return of(noStandings('Categoria não encontrada'));
        return this.findSeason(seasons, category.id, seasonYear).pipe(
          switchMap(season => (season ? this.loadTables(category.id, season.id) : of(noStandings()))),
        );
      }),
      catchError(() => of(noStandings('Erro ao carregar categorias'))),
    );
  }

  /**
   * Drivers show as soon as they arrive. Teams and manufacturers are asked only afterwards, so the first
   * table never waits on them; they are needed only to know whether their tab exists.
   */
  private loadTables(categoryId: string, seasonId: string): Observable<StandingsState> {
    return this.standingDriversService.getByCategoryAndSeason(categoryId, seasonId).pipe(
      map(driversTable),
      switchMap(drivers => {
        const withDrivers = { ...emptyTables(), drivers };
        return concat(
          of(shown(withDrivers)),
          this.extraTables(categoryId, seasonId).pipe(map(extra => shown({ ...withDrivers, ...extra }))),
        );
      }),
      catchError(error => of(noStandings(error?.message || 'Erro ao carregar classificação'))),
    );
  }

  private extraTables(categoryId: string, seasonId: string): Observable<Pick<Tables, StandingTable>> {
    const optional = (table: StandingTable) =>
      this.standingEntriesService.getByCategoryAndSeason(table, categoryId, seasonId).pipe(
        map(entriesTable),
        catchError(error => {
          // The extra tabs are optional: hide the tab, but leave a trace of why.
          console.warn(`Classificação de ${table} indisponível`, error);
          return of(EMPTY_TABLE);
        }),
      );
    return forkJoin({ teams: optional('teams'), manufacturers: optional('manufacturers') });
  }

  /** A null list means the seasons failed to load: the current season still has its own endpoint. */
  private allSeasons(): Observable<Season[] | null> {
    return this.seasonService.getAllSeasons().pipe(catchError(() => of(null)));
  }

  private findSeason(seasons: Season[] | null, categoryId: string, seasonYear: number): Observable<Season | null> {
    if (seasons) return of(seasons.find(s => s.year === seasonYear && s.category?.id === categoryId) ?? null);
    return seasonYear === currentSeasonYear()
      ? this.seasonService.getCurrentSeasonByCategoryId(categoryId).pipe(catchError(() => of(null)))
      : of(null);
  }
}

const shown = (tables: Tables): StandingsState => ({ tables, error: '', loading: false });

function findCategory(categories: Category[], key: string): Category | undefined {
  return categories.find(
    cat => cat.name === key || cat.categoryShort === key || cat.name.toUpperCase().replace(/\s+/g, '') === key,
  );
}
