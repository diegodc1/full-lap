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
});
