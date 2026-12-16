import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { MapData } from '../models/map.model';
import { MapService } from './map.service';

describe('MapService', () => {
  let service: MapService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MapService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests GET /api/map with the selected season and caches per season', () => {
    const payload: MapData = { circuits: [], events: [], categories: [] };
    let firstResult: MapData | undefined;
    let secondResult: MapData | undefined;

    service.getMapData(2026).subscribe(res => (firstResult = res));
    service.getMapData(2026).subscribe(res => (secondResult = res));

    const req = httpMock.expectOne(`${environment.apiUrl}/map?season=2026`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    expect(firstResult).toEqual(payload);
    expect(secondResult).toEqual(payload);
  });

  it('propagates API errors without mock data and evicts cache so retry fetches again', () => {
    let errored = false;
    service.getMapData(2027).subscribe({
      next: () => fail('Expected API error instead of fallback payload'),
      error: () => (errored = true),
    });

    const firstReq = httpMock.expectOne(`${environment.apiUrl}/map?season=2027`);
    firstReq.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });
    expect(errored).toBeTrue();

    const payload: MapData = { circuits: [], events: [], categories: [] };
    let retriedResult: MapData | undefined;
    service.getMapData(2027).subscribe(res => (retriedResult = res));

    const retryReq = httpMock.expectOne(`${environment.apiUrl}/map?season=2027`);
    retryReq.flush(payload);
    expect(retriedResult).toEqual(payload);
  });

  it('fetches Natural Earth GeoJSON boundaries from assets', () => {
    let loaded = false;
    service.getBoundaryGeoJson('brazil-states').subscribe(fc => {
      loaded = fc.type === 'FeatureCollection';
    });
    const req = httpMock.expectOne('assets/map/brazil-states.geojson');
    req.flush({ type: 'FeatureCollection', features: [] });
    expect(loaded).toBeTrue();
  });
});
