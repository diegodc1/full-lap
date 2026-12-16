import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { FeatureCollection, Geometry } from 'geojson';
import { Observable, catchError, shareReplay, throwError, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { MapData } from '../models/map.model';

const MAP_REQUEST_TIMEOUT_MS = 10_000;

@Injectable({ providedIn: 'root' })
export class MapService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/map`;
  private readonly cache = new Map<string, Observable<MapData>>();
  private readonly geoCache = new Map<'world' | 'brazil-states', Observable<FeatureCollection<Geometry>>>();

  getMapData(season?: number): Observable<MapData> {
    const key = season != null ? String(season) : 'default';
    const cached = this.cache.get(key);
    if (cached) return cached;

    let params = new HttpParams();
    if (season != null) {
      params = params.set('season', String(season));
    }

    const req$ = this.http.get<MapData>(this.apiUrl, { params }).pipe(
      timeout(MAP_REQUEST_TIMEOUT_MS),
      catchError(err => {
        // Evict failed requests so the user can retry from the UI error state.
        this.cache.delete(key);
        return throwError(() => err);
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

    const req$ = this.http.get<FeatureCollection<Geometry>>(path).pipe(
      catchError(err => {
        this.geoCache.delete(kind);
        return throwError(() => err);
      }),
      shareReplay(1)
    );
    this.geoCache.set(kind, req$);
    return req$;
  }
}
