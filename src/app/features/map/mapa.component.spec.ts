import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { MAP_MOCK_DATA } from '../../services/testing/map.mock';
import { FlMapComponent } from '../../shared/ui/fl-map/fl-map.component';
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
  });

  afterEach(() => {
    httpMock.verify();
  });

  function flushSuccess(): void {
    const req = httpMock.expectOne(`${environment.apiUrl}/map?season=${component.season()}`);
    req.flush(MAP_MOCK_DATA);
    fixture.detectChanges();
  }

  function flushBoundaries(): void {
    httpMock.expectOne('assets/map/world-countries.geojson').flush({ type: 'FeatureCollection', features: [] });
    httpMock.expectOne('assets/map/brazil-states.geojson').flush({ type: 'FeatureCollection', features: [] });
  }

  it('loads circuit pins by default and updates count', () => {
    flushSuccess();
    expect(component.status()).toBe('ready');
    expect(component.mode()).toBe('circuits');
    expect(component.pins().length).toBe(MAP_MOCK_DATA.circuits.length);
    expect(component.countLabel()).toContain('circuitos no mapa');
  });

  it('switches modes between Circuitos, Corridas and Categorias cleanly', () => {
    flushSuccess();
    component.setMode('races');
    fixture.detectChanges();
    expect(component.pins().every(p => p.kind === 'race')).toBeTrue();
    expect(component.hasApproximatePins()).toBeTrue();

    component.setMode('categories');
    fixture.detectChanges();
    flushBoundaries();
    expect(component.pins()).toEqual([]);
    expect(component.regionPaints().length).toBeGreaterThan(0);
    expect(fixture.nativeElement.querySelector('.legend-panel')).not.toBeNull();
    const flMap = fixture.debugElement.query(By.directive(FlMapComponent))?.componentInstance as FlMapComponent;
    expect(flMap.cluster()).toBeTrue();
  });

  it('supports multi-category filtering and clearing', () => {
    flushSuccess();
    const firstId = MAP_MOCK_DATA.categories[0].id;
    const secondId = MAP_MOCK_DATA.categories[1].id;

    component.toggleCategory(firstId);
    component.toggleCategory(secondId);
    expect(component.selectedCategoryIds().size).toBe(2);

    component.clearCategories();
    expect(component.selectedCategoryIds().size).toBe(0);
  });

  it('opens a detail card with approximate indicator when an approximate race pin is selected', () => {
    flushSuccess();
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
    flushSuccess();
    component.setMode('categories');
    component.onRegionSelected({ countryCode: 'BR', stateCode: 'SP', regionName: 'São Paulo' });
    fixture.detectChanges();
    flushBoundaries();

    const sheet = fixture.nativeElement.querySelector('.detail-sheet') as HTMLElement;
    expect(sheet.textContent).toContain('São Paulo (SP, Brasil)');
    expect(sheet.textContent).toContain('Ver categoria');
    expect(fixture.nativeElement.querySelector('.legend-panel')?.classList).toContain('hidden-on-mobile');

    component.closeSelection();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.legend-panel')?.classList).not.toContain('hidden-on-mobile');
  });

  it('ignores late responses from the previous season on rapid switch so stale data never overwrites', () => {
    const initialYear = component.season();
    const nextYear = component.seasons.find(y => y !== initialYear)!;

    const firstReq = httpMock.expectOne(`${environment.apiUrl}/map?season=${initialYear}`);
    component.setSeason(String(nextYear));

    const secondReq = httpMock.expectOne(`${environment.apiUrl}/map?season=${nextYear}`);
    secondReq.flush({ ...MAP_MOCK_DATA, circuits: [MAP_MOCK_DATA.circuits[0]] });
    fixture.detectChanges();
    expect(component.pins().length).toBe(1);

    // Simulate slow previous-season response arriving after the newer season already rendered.
    firstReq.flush(MAP_MOCK_DATA);
    fixture.detectChanges();

    expect(component.status()).toBe('ready');
    expect(component.pins().length).toBe(1);
  });

  it('shows error state with zero pins and allows retrying when the API fails', () => {
    const failedReq = httpMock.expectOne(`${environment.apiUrl}/map?season=${component.season()}`);
    failedReq.flush('Unavailable', { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();

    expect(component.status()).toBe('error');
    expect(component.pins()).toEqual([]);
    expect(component.regionPaints()).toEqual([]);

    const errorBox = fixture.nativeElement.querySelector('.map-error') as HTMLElement;
    expect(errorBox).not.toBeNull();
    expect(errorBox.getAttribute('role')).toBe('alert');
    const retryBtn = errorBox.querySelector('button') as HTMLButtonElement;
    expect(retryBtn.textContent).toContain('Tentar de novo');

    retryBtn.click();
    fixture.detectChanges();
    flushSuccess();

    expect(component.status()).toBe('ready');
    expect(component.pins().length).toBe(MAP_MOCK_DATA.circuits.length);
  });

  it('toggles fullscreen overlay, locks body scroll, resizes the map and exits on Escape', () => {
    flushSuccess();
    const flMap = fixture.debugElement.query(By.directive(FlMapComponent))?.componentInstance as FlMapComponent;
    const resizeSpy = spyOn(flMap, 'resize');

    const toggleBtn = fixture.nativeElement.querySelector('.fullscreen-toggle') as HTMLButtonElement;
    expect(component.isFullscreen()).toBeFalse();
    expect(document.body.style.overflow).not.toBe('hidden');

    toggleBtn.click();
    fixture.detectChanges();

    expect(component.isFullscreen()).toBeTrue();
    expect(fixture.nativeElement.querySelector('.mapa-page')?.classList).toContain('is-fullscreen');
    expect(document.body.style.overflow).toBe('hidden');
    expect(toggleBtn.textContent).toContain('Sair da tela cheia');
    expect(resizeSpy).toHaveBeenCalledTimes(1);

    // Collapsing and reopening the fullscreen sidebar triggers map resize cleanly.
    const wasOpen = component.sidebarOpen();
    component.toggleSidebar();
    fixture.detectChanges();
    expect(component.sidebarOpen()).toBe(!wasOpen);
    expect(resizeSpy).toHaveBeenCalledTimes(2);

    if (component.sidebarOpen()) {
      expect(fixture.nativeElement.querySelector('.fs-sidebar')).not.toBeNull();
    } else {
      expect(fixture.nativeElement.querySelector('.fs-sidebar')).toBeNull();
      expect(fixture.nativeElement.querySelector('.fs-sidebar-reopen')).not.toBeNull();
    }

    const toggleSidebarBtn = fixture.nativeElement.querySelector(
      component.sidebarOpen() ? '.fs-sidebar-collapse' : '.fs-sidebar-reopen'
    ) as HTMLButtonElement;
    toggleSidebarBtn.click();
    fixture.detectChanges();
    expect(component.sidebarOpen()).toBe(wasOpen);
    expect(resizeSpy).toHaveBeenCalledTimes(3);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(component.isFullscreen()).toBeFalse();
    expect(component.sidebarOpen()).toBeFalse();
    expect(document.body.style.overflow).not.toBe('hidden');
    expect(toggleBtn.textContent).toContain('Tela cheia');
    expect(resizeSpy).toHaveBeenCalledTimes(4);
  });

  it('updates category toggle counts per mode and dims zero-count categories while keeping them clickable', () => {
    const emptyCat = {
      id: 'cat-empty',
      name: 'Copa Truck',
      shortName: 'TRUCK',
      color: '#64748B',
      eventCount: 0,
      regions: [],
    };
    const req = httpMock.expectOne(`${environment.apiUrl}/map?season=${component.season()}`);
    req.flush({
      ...MAP_MOCK_DATA,
      categories: [...MAP_MOCK_DATA.categories, emptyCat],
    });
    fixture.detectChanges();

    const toggles = [...fixture.nativeElement.querySelectorAll('.opt-rail .cat-toggle')] as HTMLButtonElement[];
    const totalCount = () => toggles[0].querySelector('.cat-count')?.textContent?.trim();
    const emptyBtn = toggles.find(btn => btn.textContent?.includes('Copa Truck'))!;

    expect(toggles[0].getAttribute('aria-pressed')).toBe('true');
    expect(totalCount()).toBe(String(component.pins().length));
    expect(emptyBtn.classList).toContain('is-empty');
    expect(emptyBtn.disabled).toBeFalse();
    expect(emptyBtn.querySelector('.cat-count')?.textContent?.trim()).toBe('0');

    // Zero-count toggle remains interactive with proper aria-pressed state.
    emptyBtn.click();
    fixture.detectChanges();
    expect(emptyBtn.getAttribute('aria-pressed')).toBe('true');
    expect(component.isCategorySelected('cat-empty')).toBeTrue();
    toggles[0].click();
    fixture.detectChanges();

    // Switching modes updates counts to races and regions.
    component.setMode('races');
    fixture.detectChanges();
    expect(totalCount()).toBe(String(component.pins().length));

    component.setMode('categories');
    fixture.detectChanges();
    flushBoundaries();
    expect(totalCount()).toBe(String(component.regionPaints().length));
  });

  it('docks the region panel alongside the map with resize while keeping circuit and race cards floating', () => {
    flushSuccess();
    const flMap = fixture.debugElement.query(By.directive(FlMapComponent))?.componentInstance as FlMapComponent;
    const resizeSpy = spyOn(flMap, 'resize');

    // Circuit pin keeps floating card and triggers no resize.
    component.onPinSelected(component.pins()[0]);
    fixture.detectChanges();
    httpMock.expectOne(r => r.url.endsWith('/circuits') && r.params.get('view') === 'summary').flush([]);
    expect(fixture.nativeElement.querySelector('.map-stage')?.classList).not.toContain('has-region-dock');
    expect(fixture.nativeElement.querySelector('app-map-detail-card')?.classList).not.toContain('is-docked-host');
    expect(resizeSpy).not.toHaveBeenCalled();

    // Region click docks right panel and resizes map.
    component.setMode('categories');
    fixture.detectChanges();
    flushBoundaries();
    component.onRegionSelected({ countryCode: 'BR', stateCode: 'SP', regionName: 'São Paulo' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.map-stage')?.classList).toContain('has-region-dock');
    expect(fixture.nativeElement.querySelector('app-map-detail-card')?.classList).toContain('is-docked-host');
    expect(resizeSpy).toHaveBeenCalledTimes(1);

    component.closeSelection();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.map-stage')?.classList).not.toContain('has-region-dock');
    expect(resizeSpy).toHaveBeenCalledTimes(2);
  });
});
