import { SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { Category } from '../../../models/category.model';
import { Season } from '../../../models/season.model';
import { StandingDrivers } from '../../../models/standing-drivers.model';
import { CategoryService } from '../../../services/category.service';
import { SeasonService } from '../../../services/season.service';
import { StandingDriversService } from '../../../services/standing-drivers.service';
import { StandingEntriesService } from '../../../services/standing-entries.service';
import { StandingEntry, StandingTable } from '../../../models/standing-entry.model';
import { DriverStandingsComponent } from './driver-standings.component';

const F1: Category = {
  id: 'cat-f1',
  name: 'Fórmula 1',
  country: 'Global',
  categoryShort: 'FORMULA1',
  type: 'MONOPOSTO',
};

const SEASONS: Season[] = [
  { id: 's-2025', name: 'F1 2025', category: F1, year: 2025 },
  { id: 's-2026', name: 'F1 2026', category: F1, year: 2026 },
];

describe('DriverStandingsComponent', () => {
  let fixture: ComponentFixture<DriverStandingsComponent>;
  let component: DriverStandingsComponent;
  let categoryService: jasmine.SpyObj<CategoryService>;
  let seasonService: jasmine.SpyObj<SeasonService>;
  let standingsService: jasmine.SpyObj<StandingDriversService>;
  let entriesService: jasmine.SpyObj<StandingEntriesService>;

  beforeEach(async () => {
    categoryService = jasmine.createSpyObj<CategoryService>('CategoryService', ['getAllCategories']);
    seasonService = jasmine.createSpyObj<SeasonService>('SeasonService', ['getAllSeasons', 'getCurrentSeasonByCategoryId']);
    standingsService = jasmine.createSpyObj<StandingDriversService>('StandingDriversService', ['getByCategoryAndSeason']);

    entriesService = jasmine.createSpyObj<StandingEntriesService>('StandingEntriesService', ['getByCategoryAndSeason']);
    entriesService.getByCategoryAndSeason.and.returnValue(of([]));
    categoryService.getAllCategories.and.returnValue(of([F1]));
    seasonService.getAllSeasons.and.returnValue(of(SEASONS));

    await TestBed.configureTestingModule({
      imports: [DriverStandingsComponent],
      providers: [
        { provide: CategoryService, useValue: categoryService },
        { provide: SeasonService, useValue: seasonService },
        { provide: StandingDriversService, useValue: standingsService },
        { provide: StandingEntriesService, useValue: entriesService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DriverStandingsComponent);
    component = fixture.componentInstance;
  });

  it('shows loading on first load and when switching seasonYear, ignoring stale responses', () => {
    const req2026$ = new Subject<StandingDrivers[]>();
    const req2025$ = new Subject<StandingDrivers[]>();
    standingsService.getByCategoryAndSeason.and.callFake((_catId, seasonId) =>
      seasonId === 's-2025' ? req2025$ : req2026$,
    );

    component.categoryKey = 'FORMULA1';
    component.seasonYear = 2026;
    fixture.detectChanges();

    expect(component.isLoading()).toBeTrue();
    expect(fixture.nativeElement.querySelector('.loading-container')).not.toBeNull();

    req2026$.next([
      { id: 'd1', position: 1, driverName: 'Max Verstappen', teamName: 'Red Bull', points: 400 } as StandingDrivers,
    ]);
    req2026$.complete();
    fixture.detectChanges();

    expect(component.isLoading()).toBeFalse();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Max Verstappen');

    // Switch to 2025 (stays pending), then rapidly to 2027 (no season yet)
    component.seasonYear = 2025;
    component.ngOnChanges({ seasonYear: new SimpleChange(2026, 2025, false) });
    fixture.detectChanges();
    expect(component.isLoading()).toBeTrue();

    component.seasonYear = 2027;
    component.ngOnChanges({ seasonYear: new SimpleChange(2025, 2027, false) });
    fixture.detectChanges();

    // Late 2025 response should be ignored because switchMap switched to 2027
    req2025$.next([
      { id: 'd2', position: 1, driverName: 'Lando Norris', teamName: 'McLaren', points: 350 } as StandingDrivers,
    ]);
    req2025$.complete();
    fixture.detectChanges();

    expect(component.isLoading()).toBeFalse();
    expect(component.tables().drivers.rows).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nenhum dado de classificação disponível');
  });

  const render = (tables: Partial<Record<StandingTable, StandingEntry[]>>) => {
    standingsService.getByCategoryAndSeason.and.returnValue(of([
      { id: 'd1', position: 1, driverName: 'Max Verstappen', teamName: 'Red Bull', points: 400,
        sourceName: 'Formula 1', sourceUrl: 'https://www.formula1.com' } as StandingDrivers,
    ]));
    entriesService.getByCategoryAndSeason.and.callFake((table: StandingTable) => of(tables[table] ?? []));
    component.categoryKey = 'FORMULA1';
    component.seasonYear = 2026;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const tabNames = (page: HTMLElement) => Array.from(page.querySelectorAll('.tabs button')).map(b => b.textContent?.trim());

  it('shows only the drivers tab when the category has only the drivers table', () => {
    const page = render({});
    expect(tabNames(page)).toEqual(['Pilotos']);
    expect(page.querySelector('.standings-title')?.textContent).toBe('Classificação');
  });

  it('adds a tab only for the tables that have rows and switches between them', () => {
    const page = render({
      teams: [{ id: 't1', name: 'McLaren', position: 1, points: 800, sourceName: 'Formula 1', sourceUrl: 'https://www.formula1.com' }],
    });
    expect(tabNames(page)).toEqual(['Pilotos', 'Equipes']);

    (page.querySelectorAll<HTMLButtonElement>('.tabs button')[1]).click();
    fixture.detectChanges();
    expect(page.querySelector('.header-driver')?.textContent).toBe('Equipe');
    expect(page.querySelector('.table-body')?.textContent).toContain('McLaren');
  });

  it('credits the source of the table shown, opening it in a new tab', () => {
    const link = render({}).querySelector<HTMLAnchorElement>('.credit a');
    expect(link?.textContent).toBe('Formula 1');
    expect(link?.getAttribute('href')).toBe('https://www.formula1.com/');
    expect(link?.target).toBe('_blank');
    expect(link?.rel).toBe('noopener');
  });

  it('still shows drivers when the teams table fails to load', () => {
    standingsService.getByCategoryAndSeason.and.returnValue(of([
      { id: 'd1', position: 1, driverName: 'Max Verstappen', teamName: 'Red Bull', points: 400 } as StandingDrivers,
    ]));
    entriesService.getByCategoryAndSeason.and.returnValue(throwError(() => new Error('500')));
    component.categoryKey = 'FORMULA1';
    component.seasonYear = 2026;
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Max Verstappen');
    expect(tabNames(page)).toEqual(['Pilotos']);
    expect(page.querySelector('.credit')).toBeNull();
  });
  it('shows the drivers without waiting for the teams and manufacturers tables', () => {
    const drivers$ = new Subject<StandingDrivers[]>();
    const teams$ = new Subject<StandingEntry[]>();
    standingsService.getByCategoryAndSeason.and.returnValue(drivers$);
    entriesService.getByCategoryAndSeason.and.callFake((table: StandingTable) => (table === 'teams' ? teams$ : of([])));
    component.categoryKey = 'FORMULA1';
    component.seasonYear = 2026;
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(entriesService.getByCategoryAndSeason).not.toHaveBeenCalled();
    // Title and tab bar are there from the start, so nothing below them moves when the other tables arrive.
    expect(page.querySelector('.standings-title')?.textContent).toBe('Classificação');
    expect(tabNames(page)).toEqual(['Pilotos']);

    drivers$.next([{ id: 'd1', position: 1, driverName: 'Max Verstappen', teamName: 'Red Bull', points: 400 } as StandingDrivers]);
    drivers$.complete();
    fixture.detectChanges();
    expect(page.textContent).toContain('Max Verstappen');
    expect(tabNames(page)).toEqual(['Pilotos']);
    expect(page.querySelector('.standings-title')?.textContent).toBe('Classificação');

    teams$.next([{ id: 't1', name: 'McLaren', position: 1, points: 800 } as StandingEntry]);
    teams$.complete();
    fixture.detectChanges();
    expect(tabNames(page)).toEqual(['Pilotos', 'Equipes']);
    expect(page.querySelector('.table-body')?.textContent).not.toContain('McLaren');
  });

  it('asks for categories and seasons at the same time', () => {
    const categories$ = new Subject<Category[]>();
    categoryService.getAllCategories.and.returnValue(categories$);
    standingsService.getByCategoryAndSeason.and.returnValue(of([]));
    component.categoryKey = 'FORMULA1';
    component.seasonYear = 2026;
    fixture.detectChanges();
    expect(seasonService.getAllSeasons).toHaveBeenCalled();
    categories$.next([F1]);
    categories$.complete();
    expect(standingsService.getByCategoryAndSeason).toHaveBeenCalledWith('cat-f1', jasmine.any(String));
  });
});
