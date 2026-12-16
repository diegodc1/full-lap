import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MapDetailCardComponent } from './map-detail-card.component';

describe('MapDetailCardComponent', () => {
  let component: MapDetailCardComponent;
  let fixture: ComponentFixture<MapDetailCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MapDetailCardComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(MapDetailCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('selection', {
      kind: 'race',
      event: {
        id: 'evt-1',
        slug: 'gp-teste',
        name: 'GP Teste',
        dateInitial: '2026-05-30',
        dateFinal: '2026-06-01',
        city: 'Mônaco',
        country: 'Mônaco',
        categoryId: 'cat-1',
      },
    });
    fixture.detectChanges();
  });

  it('formats same-day, same-month, cross-month and cross-year race date ranges cleanly', () => {
    expect(component.dateRangeLabel('2026-05-30', '2026-05-30')).toBe('30 de maio, 2026');
    expect(component.dateRangeLabel('2026-11-06', '2026-11-08')).toBe('06–08 de novembro, 2026');
    expect(component.dateRangeLabel('2026-05-30', '2026-06-01')).toBe('30 de maio – 01 de junho, 2026');
    expect(component.dateRangeLabel('2026-12-31', '2027-01-02')).toBe('31 de dezembro, 2026 – 02 de janeiro, 2027');
  });

  it('shows up to 5 upcoming region races initially and expands all on "Ver todas"', () => {
    const cat = { id: 'cat-1', name: 'Stock Car', shortName: 'STOCK_CAR', color: '#009B3A', eventCount: 7, regions: [] };
    const races = Array.from({ length: 7 }, (_, idx) => ({
      category: cat,
      event: {
        id: `evt-${idx + 1}`,
        slug: `etapa-${idx + 1}`,
        name: `Etapa ${idx + 1}`,
        dateInitial: `2027-0${idx + 1}-10`,
        dateFinal: `2027-0${idx + 1}-12`,
        categoryId: 'cat-1',
      },
    }));

    fixture.componentRef.setInput('selection', {
      kind: 'region',
      region: {
        countryCode: 'BR',
        stateCode: 'SP',
        regionName: 'São Paulo (SP, Brasil)',
        categories: [cat],
        racesKind: 'upcoming',
        races,
      },
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.region-races-heading')?.textContent)
      .toContain('Próximas corridas');
    let items = fixture.nativeElement.querySelectorAll('.region-races li');
    expect(items.length).toBe(5);
    expect(items[0].textContent).toContain('Etapa 1');
    expect(items[0].textContent).toContain('Stock Car');
    expect(items[0].querySelector('a')?.getAttribute('href')).toContain('/race/etapa-1');

    const moreBtn = fixture.nativeElement.querySelector('.region-races-more') as HTMLButtonElement;
    expect(moreBtn).not.toBeNull();
    expect(moreBtn.textContent).toContain('Ver todas (7)');

    moreBtn.click();
    fixture.detectChanges();

    items = fixture.nativeElement.querySelectorAll('.region-races li');
    expect(items.length).toBe(7);
    expect(fixture.nativeElement.querySelector('.region-races-more')).toBeNull();
  });

  it('shows "Corridas da temporada" with up to 5 + "Ver todas" when a season has ended', () => {
    const cat = { id: 'cat-1', name: 'Fórmula 1', shortName: 'FORMULA1', color: '#E10600', eventCount: 6, regions: [] };
    const races = Array.from({ length: 6 }, (_, idx) => ({
      category: cat,
      event: {
        id: `evt-past-${idx + 1}`,
        slug: `gp-passado-${idx + 1}`,
        name: `GP Passado ${idx + 1}`,
        dateInitial: `2025-0${6 - idx}-10`,
        dateFinal: `2025-0${6 - idx}-12`,
        categoryId: 'cat-1',
      },
    }));

    fixture.componentRef.setInput('selection', {
      kind: 'region',
      region: {
        countryCode: 'US',
        stateCode: null,
        regionName: 'Estados Unidos',
        categories: [cat],
        racesKind: 'season',
        races,
      },
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.region-races-heading')?.textContent)
      .toContain('Corridas da temporada');
    let items = fixture.nativeElement.querySelectorAll('.region-races li');
    expect(items.length).toBe(5);

    const moreBtn = fixture.nativeElement.querySelector('.region-races-more') as HTMLButtonElement;
    expect(moreBtn?.textContent).toContain('Ver todas (6)');
    moreBtn.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.region-races li').length).toBe(6);
  });

  it('renders an empty message only when a clicked region has no races in the season', () => {
    const cat = { id: 'cat-1', name: 'Fórmula 1', shortName: 'FORMULA1', color: '#E10600', eventCount: 1, regions: [] };
    fixture.componentRef.setInput('selection', {
      kind: 'region',
      region: {
        countryCode: 'MC',
        stateCode: null,
        regionName: 'Mônaco',
        categories: [cat],
        racesKind: 'season',
        races: [],
      },
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.region-races')).toBeNull();
    expect(fixture.nativeElement.querySelector('.region-races-empty')?.textContent)
      .toContain('Nenhuma corrida');
    expect(fixture.nativeElement.querySelector('.detail-sheet')?.classList).toContain('is-docked');
    expect(fixture.nativeElement.querySelector('.dock-head')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.dock-body')).not.toBeNull();
  });

  it('keeps race and circuit cards as floating cards without is-docked', () => {
    expect(fixture.nativeElement.querySelector('.detail-sheet')?.classList).not.toContain('is-docked');
    fixture.componentRef.setInput('selection', {
      kind: 'circuit',
      circuit: { id: 'cir-1', slug: 'interlagos', name: 'Interlagos' },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail-sheet')?.classList).not.toContain('is-docked');
  });
});
