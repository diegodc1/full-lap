import { SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { RaceEvent } from '../../../models/event.model';
import { EventService } from '../../../services/event.service';
import { CategoryContentComponent } from './category-content.component';

const race = (id: string, description: string, date: string): RaceEvent => ({
  id,
  name: description,
  description,
  dateInitial: date,
  dateFinal: date,
  city: 'São Paulo',
  country: 'Brasil',
  countryFlagCode: 'br',
  slug: id,
  category: { id: 'c1', name: 'Fórmula 1', country: 'Global', categoryShort: 'FORMULA1', type: 'MONOPOSTO' },
  season: { id: 's1', name: 'Fórmula 1 - 2026', category: { id: 'c1', name: 'Fórmula 1', country: 'Global', categoryShort: 'FORMULA1', type: 'MONOPOSTO' }, year: 2026 },
  circuit: { id: 'cir1', name: 'Interlagos', description: '', length: 4.3, yearInauguration: 1940, qtdCurves: 15, country: 'Brasil', pathImage: '' },
  youtubeVideoUrls: [],
  curiosity: '',
});

describe('CategoryContentComponent', () => {
  let fixture: ComponentFixture<CategoryContentComponent>;
  let component: CategoryContentComponent;
  let eventService: jasmine.SpyObj<EventService>;

  beforeEach(async () => {
    eventService = jasmine.createSpyObj<EventService>('EventService', ['getAllByCategoryNameAndSeasonYear']);

    await TestBed.configureTestingModule({
      imports: [CategoryContentComponent],
      providers: [provideRouter([]), { provide: EventService, useValue: eventService }],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryContentComponent);
    component = fixture.componentInstance;
  });

  it('includes 2025..currentYear+1 with current year selected and shows loading before response', () => {
    const pending$ = new Subject<RaceEvent[]>();
    eventService.getAllByCategoryNameAndSeasonYear.and.returnValue(pending$);

    component.categoryKey = 'FORMULA1';
    component.ngOnChanges({ categoryKey: new SimpleChange('', 'FORMULA1', true) });
    fixture.detectChanges();

    const currentYear = new Date().getFullYear();
    expect(component.selectedSeasonYear()).toBe(currentYear);
    expect(component.stateOptions.map(o => o.value)).toContain(currentYear + 1);
    expect(fixture.nativeElement.querySelector('[aria-busy="true"]')).not.toBeNull();

    pending$.next([race('interlagos-2026', 'GP de São Paulo', '2026-11-08')]);
    pending$.complete();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[aria-busy="true"]')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('GP de São Paulo');
  });

  it('ignores stale responses when switching years quickly and shows empty state for unpublished season', () => {
    const req2026$ = new Subject<RaceEvent[]>();
    const req2025$ = new Subject<RaceEvent[]>();
    const req2027$ = new Subject<RaceEvent[]>();
    eventService.getAllByCategoryNameAndSeasonYear.and.callFake((_cat, year) => {
      if (year === 2025) return req2025$;
      if (year === 2027) return req2027$;
      return req2026$;
    });

    component.categoryKey = 'FORMULA1';
    component.ngOnChanges({ categoryKey: new SimpleChange('', 'FORMULA1', true) });
    req2026$.next([race('interlagos-2026', 'GP 2026', '2026-11-08')]);
    req2026$.complete();
    fixture.detectChanges();

    component.selectSeason(2025);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[aria-busy="true"]')).not.toBeNull();

    component.selectSeason(2027);
    fixture.detectChanges();

    // Even if 2025 emitted after switching to 2027, switchMap cancelled it
    req2025$.next([race('interlagos-2025', 'GP 2025', '2025-11-09')]);
    req2025$.complete();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('GP 2025');

    req2027$.next([]);
    req2027$.complete();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Calendário 2027 ainda não publicado');
  });
});
