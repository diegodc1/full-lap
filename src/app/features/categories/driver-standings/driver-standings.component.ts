import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, forkJoin, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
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
}

const noStandings = (error = ''): StandingsState => ({ tables: emptyTables(), error });

/** Drivers standings of the category's season, with teams and manufacturers tabs when the category has them. */
@Component({
  selector: 'app-driver-standings',
  standalone: true,
  imports: [SourceCreditComponent],
  templateUrl: './driver-standings.component.html',
  styleUrl: './driver-standings.component.scss',
})
export class DriverStandingsComponent implements OnInit, OnChanges {
  @Input() categoryKey: string = '';
  @Input() seasonYear: number = currentSeasonYear();

  readonly labels = TAB_LABELS;
  tables: Tables = emptyTables();
  tabs: StandingTab[] = ['drivers'];
  selected: StandingTab = 'drivers';
  isLoading = false;
  errorMessage = '';

  private readonly loadRequests$ = new Subject<{ categoryKey: string; seasonYear: number }>();

  constructor(
    private standingDriversService: StandingDriversService,
    private standingEntriesService: StandingEntriesService,
    private categoryService: CategoryService,
    private seasonService: SeasonService,
  ) {
    this.loadRequests$
      .pipe(
        tap(({ categoryKey }) => {
          this.errorMessage = '';
          this.isLoading = !!categoryKey;
        }),
        switchMap(({ categoryKey, seasonYear }) =>
          categoryKey ? this.resolveStandings(categoryKey, seasonYear) : of(noStandings()),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(state => this.show(state));
  }

  get current(): Table {
    return this.tables[this.selected];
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
    this.selected = tab;
  }

  private requestLoad(): void {
    this.loadRequests$.next({ categoryKey: this.categoryKey, seasonYear: this.seasonYear });
  }

  private show({ tables, error }: StandingsState): void {
    this.tables = tables;
    this.tabs = visibleTabs(tables);
    if (!this.tabs.includes(this.selected)) this.selected = 'drivers';
    this.errorMessage = error;
    this.isLoading = false;
  }

  private resolveStandings(categoryKey: string, seasonYear: number): Observable<StandingsState> {
    return this.categoryService.getAllCategories().pipe(
      switchMap(categories => {
        const category = findCategory(categories, categoryKey);
        if (!category) return of(noStandings('Categoria não encontrada'));
        return this.findSeason(category.id, seasonYear).pipe(
          switchMap(season => (season ? this.loadTables(category.id, season.id) : of(noStandings()))),
        );
      }),
      catchError(() => of(noStandings('Erro ao carregar categorias'))),
    );
  }

  private loadTables(categoryId: string, seasonId: string): Observable<StandingsState> {
    const optional = (table: StandingTable) =>
      this.standingEntriesService.getByCategoryAndSeason(table, categoryId, seasonId).pipe(
        map(entriesTable),
        catchError(error => {
          // The extra tabs are optional: hide the tab, but leave a trace of why.
          console.warn(`Classificação de ${table} indisponível`, error);
          return of(EMPTY_TABLE);
        }),
      );
    return forkJoin({
      drivers: this.standingDriversService.getByCategoryAndSeason(categoryId, seasonId).pipe(map(driversTable)),
      teams: optional('teams'),
      manufacturers: optional('manufacturers'),
    }).pipe(
      map(tables => ({ tables, error: '' })),
      catchError(error => of(noStandings(error?.message || 'Erro ao carregar classificação'))),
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
}

function findCategory(categories: Category[], key: string): Category | undefined {
  return categories.find(
    cat => cat.name === key || cat.categoryShort === key || cat.name.toUpperCase().replace(/\s+/g, '') === key,
  );
}
