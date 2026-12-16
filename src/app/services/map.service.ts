import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import type { FeatureCollection, Geometry } from 'geojson';
import { Observable, catchError, of, shareReplay, tap, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { MapData } from '../models/map.model';
import { mockMapDataForSeason } from './map.mock';

const MAP_REQUEST_TIMEOUT_MS = 3_500;

/** Fetches aggregated map data (GET /api/map?season=<year>) with a contract-matched mock fallback while HAG-61 ships. */
@Injectable({ providedIn: 'root' })
export class MapService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/map`;
  private readonly cache = new Map<string, Observable<MapData>>();
  private readonly geoCache = new Map<'world' | 'brazil-states', Observable<FeatureCollection<Geometry>>>();

  readonly usingMock = signal(false);

  getMapData(season?: number): Observable<MapData> {
    const key = season ? String(season) : 'default';
    const cached = this.cache.get(key);
    if (cached) return cached;

    let params = new HttpParams();
    if (season != null) {
      params = params.set('season', String(season));
    }

    const req$ = this.http.get<MapData>(this.apiUrl, { params }).pipe(
      timeout(MAP_REQUEST_TIMEOUT_MS),
      tap(() => this.usingMock.set(false)),
      catchError(() => {
        this.usingMock.set(true);
        return of(mockMapDataForSeason(season));
      }),
      shareReplay(1)
    );

    this.cache.set(key, req$);
    return req$;
  }

  getBoundaryGeoJson(kind: 'world' | 'brazil-states'): Observable<FeatureCollection<Geometry>> {
    const cached = this.geoCache.get(kind);
    if (cached) return cached;

    const path = kind === 'world'
      ? 'assets/map/world-countries.geojson'
      : 'assets/map/brazil-states.geojson';

    const req$ = this.http.get<FeatureCollection<Geometry>>(path).pipe(shareReplay(1));
    this.geoCache.set(kind, req$);
    return req$;
  }
}
