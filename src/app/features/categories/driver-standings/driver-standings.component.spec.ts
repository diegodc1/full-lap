import { SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { Category } from '../../../models/category.model';
import { Season } from '../../../models/season.model';
import { StandingDrivers } from '../../../models/standing-drivers.model';
import { CategoryService } from '../../../services/category.service';
import { SeasonService } from '../../../services/season.service';
import { StandingDriversService } from '../../../services/standing-drivers.service';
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

  beforeEach(async () => {
    categoryService = jasmine.createSpyObj<CategoryService>('CategoryService', ['getAllCategories']);
    seasonService = jasmine.createSpyObj<SeasonService>('SeasonService', ['getAllSeasons', 'getCurrentSeasonByCategoryId']);
    standingsService = jasmine.createSpyObj<StandingDriversService>('StandingDriversService', ['getByCategoryAndSeason']);

    categoryService.getAllCategories.and.returnValue(of([F1]));
    seasonService.getAllSeasons.and.returnValue(of(SEASONS));

    await TestBed.configureTestingModule({
      imports: [DriverStandingsComponent],
      providers: [
        { provide: CategoryService, useValue: categoryService },
        { provide: SeasonService, useValue: seasonService },
        { provide: StandingDriversService, useValue: standingsService },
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

    expect(component.isLoading).toBeTrue();
    expect(fixture.nativeElement.querySelector('.loading-container')).not.toBeNull();

    req2026$.next([
      { id: 'd1', position: 1, driverName: 'Max Verstappen', teamName: 'Red Bull', points: 400 } as StandingDrivers,
    ]);
    req2026$.complete();
    fixture.detectChanges();

    expect(component.isLoading).toBeFalse();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Max Verstappen');

    // Switch to 2025 (stays pending), then rapidly to 2027 (no season yet)
    component.seasonYear = 2025;
    component.ngOnChanges({ seasonYear: new SimpleChange(2026, 2025, false) });
    fixture.detectChanges();
    expect(component.isLoading).toBeTrue();

    component.seasonYear = 2027;
    component.ngOnChanges({ seasonYear: new SimpleChange(2025, 2027, false) });
    fixture.detectChanges();

    // Late 2025 response should be ignored because switchMap switched to 2027
    req2025$.next([
      { id: 'd2', position: 1, driverName: 'Lando Norris', teamName: 'McLaren', points: 350 } as StandingDrivers,
    ]);
    req2025$.complete();
    fixture.detectChanges();

    expect(component.isLoading).toBeFalse();
    expect(component.driverStandings).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nenhum dado de classificação disponível');
  });
});
