import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { MAP_MOCK_DATA } from '../../services/map.mock';
import { MapaComponent } from './mapa.component';

describe('MapaComponent', () => {
  let component: MapaComponent;
  let fixture: ComponentFixture<MapaComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MapaComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(MapaComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${environment.apiUrl}/map?season=${component.season()}`);
    req.flush(MAP_MOCK_DATA);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads circuit pins by default and updates count', () => {
    expect(component.mode()).toBe('circuits');
    expect(component.pins().length).toBe(MAP_MOCK_DATA.circuits.length);
    expect(component.countLabel()).toContain('circuitos no mapa');
  });

  it('switches modes between Circuitos, Corridas and Categorias cleanly', () => {
    component.setMode('races');
    fixture.detectChanges();
    expect(component.pins().every(p => p.kind === 'race')).toBeTrue();
    expect(component.hasApproximatePins()).toBeTrue();

    component.setMode('categories');
    fixture.detectChanges();
    expect(component.pins()).toEqual([]);
    expect(component.regionPaints().length).toBeGreaterThan(0);
    expect(fixture.nativeElement.querySelector('.legend-panel')).not.toBeNull();
  });

  it('supports multi-category filtering and clearing', () => {
    const firstId = MAP_MOCK_DATA.categories[0].id;
    const secondId = MAP_MOCK_DATA.categories[1].id;

    component.toggleCategory(firstId);
    component.toggleCategory(secondId);
    expect(component.selectedCategoryIds().size).toBe(2);

    component.clearCategories();
    expect(component.selectedCategoryIds().size).toBe(0);
  });

  it('opens a detail card with approximate indicator when an approximate race pin is selected', () => {
    component.setMode('races');
    const approxPin = component.pins().find(p => p.approximate)!;
    component.onPinSelected(approxPin);
    fixture.detectChanges();

    const sheet = fixture.nativeElement.querySelector('.detail-sheet') as HTMLElement;
    expect(sheet).not.toBeNull();
    expect(sheet.textContent).toContain('Local aproximado');
    expect(sheet.querySelector('a')?.textContent).toContain('Ver corrida');
  });

  it('opens region details with category links when a Brazilian state is clicked in Categorias mode', () => {
    component.setMode('categories');
    component.onRegionSelected({ countryCode: 'BR', stateCode: 'SP', regionName: 'São Paulo' });
    fixture.detectChanges();

    const sheet = fixture.nativeElement.querySelector('.detail-sheet') as HTMLElement;
    expect(sheet.textContent).toContain('São Paulo (SP, Brasil)');
    expect(sheet.textContent).toContain('Ver categoria');
  });
});
