import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { CircuitSummary } from '../../../../models/circuit.model';
import { CircuitService } from '../../../../services/circuit.service';
import { MapDetailCardComponent } from './map-detail-card.component';

describe('MapDetailCardComponent', () => {
  let component: MapDetailCardComponent;
  let fixture: ComponentFixture<MapDetailCardComponent>;
  let summaries$: Subject<CircuitSummary[]>;
  let summaryRequests: number;

  beforeEach(async () => {
    summaries$ = new Subject<CircuitSummary[]>();
    summaryRequests = 0;
    const circuitService = {
      getSharedCircuitSummaries: () => {
        summaryRequests++;
        return summaries$;
      },
    };

    await TestBed.configureTestingModule({
      imports: [MapDetailCardComponent],
      providers: [provideRouter([]), { provide: CircuitService, useValue: circuitService }],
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

  describe('circuit media', () => {
    const interlagos = {
      id: 'cir-1', slug: 'interlagos', name: 'Interlagos', layoutImageUrl: 'https://cdn.test/interlagos-layout.png',
    };
    const summary = (extra: Partial<CircuitSummary> = {}): CircuitSummary => ({
      id: 'cir-1', name: 'Interlagos', description: '', country: 'Brasil', pathImage: '', ...extra,
    });
    const withPhoto = summary({
      photoUrl: 'https://cdn.test/interlagos.jpg',
      photoCredit: 'Fulano',
      photoLicense: 'CC BY-SA 4.0',
      photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:Interlagos.jpg',
    });
    const el = (selector: string): HTMLElement | null => fixture.nativeElement.querySelector(selector);

    function openCircuit(): void {
      fixture.componentRef.setInput('selection', { kind: 'circuit', circuit: interlagos });
      fixture.detectChanges();
    }

    async function answer(list: CircuitSummary[]): Promise<void> {
      summaries$.next(list);
      summaries$.complete();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    it('does not look for a photo on race cards', () => {
      expect(summaryRequests).toBe(0);
    });

    it('holds the space with a placeholder while the photo is looked up', () => {
      openCircuit();

      expect(el('.photo-placeholder')).not.toBeNull();
      expect(el('.circuit-preview')).toBeNull();
      expect(el('.circuit-photo')).toBeNull();
    });

    it('shows the circuit photo in place of the layout, credited with author, licence and source', async () => {
      openCircuit();
      await answer([withPhoto]);

      const img = el('.circuit-photo img') as HTMLImageElement;
      expect(img.getAttribute('alt')).toBe('Foto do circuito Interlagos');
      expect(img.getAttribute('loading')).toBe('lazy');
      expect(img.getAttribute('src')).toContain('interlagos.jpg');
      expect(el('.circuit-preview')).toBeNull();
      expect(el('.photo-placeholder')).toBeNull();

      const credit = el('.circuit-photo figcaption')!;
      expect(credit.textContent).toContain('Fulano');
      expect(credit.textContent).toContain('CC BY-SA 4.0');
      expect(credit.querySelector('a')?.getAttribute('href')).toBe(withPhoto.photoSourceUrl!);
    });

    it('keeps the layout when the circuit has no photo', async () => {
      openCircuit();
      await answer([summary()]);

      expect(el('.circuit-photo')).toBeNull();
      expect(el('.circuit-preview img')?.getAttribute('src')).toBe(interlagos.layoutImageUrl);
    });

    it('falls back to the layout when the photo fails to load', async () => {
      openCircuit();
      await answer([withPhoto]);

      component.hidePhoto();
      fixture.detectChanges();

      expect(el('.circuit-photo')).toBeNull();
      expect(el('.circuit-preview img')).not.toBeNull();
    });

    it('keeps the layout when the photo lookup fails', async () => {
      openCircuit();
      summaries$.error(new Error('offline'));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(el('.circuit-photo')).toBeNull();
      expect(el('.circuit-preview img')).not.toBeNull();
    });
  });
});
