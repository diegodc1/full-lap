import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FlMapComponent } from './fl-map.component';

describe('FlMapComponent', () => {
  let component: FlMapComponent;
  let fixture: ComponentFixture<FlMapComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FlMapComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(FlMapComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create and expose the map region with accessible label', () => {
    expect(component).toBeTruthy();
    const region = fixture.nativeElement.querySelector('[role="region"]');
    expect(region?.getAttribute('aria-label')).toBe('Mapa interativo');
  });

  it('switches the OpenFreeMap style URL cleanly when theme or detail kind changes', () => {
    expect(component.styleUrl()).toContain('positron');
    fixture.componentRef.setInput('mapStyleKind', 'detail');
    fixture.detectChanges();
    expect(component.styleUrl()).toContain('liberty');
  });

  it('defers Natural Earth boundary GeoJSON downloads until showRegions becomes true', () => {
    expect(component.showRegions()).toBeFalse();
    httpMock.expectNone('assets/map/world-countries.geojson');
    httpMock.expectNone('assets/map/brazil-states.geojson');

    fixture.componentRef.setInput('showRegions', true);
    fixture.detectChanges();

    const worldReq = httpMock.expectOne('assets/map/world-countries.geojson');
    const brReq = httpMock.expectOne('assets/map/brazil-states.geojson');
    expect(worldReq.request.method).toBe('GET');
    expect(brReq.request.method).toBe('GET');
    worldReq.flush({ type: 'FeatureCollection', features: [] });
    brReq.flush({ type: 'FeatureCollection', features: [] });

    // Re-triggering showRegions does not refetch cached GeoJSONs.
    fixture.componentRef.setInput('showRegions', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('showRegions', true);
    fixture.detectChanges();
    httpMock.expectNone('assets/map/world-countries.geojson');
    httpMock.expectNone('assets/map/brazil-states.geojson');
  });
});
