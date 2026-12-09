import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, Observable, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AdminCategory, AdminCircuit, CategoryKey, AdminEvent, AdminNews, AdminSeason, AdminSession, AdminTransmission, CategoryRequest,
  CircuitImageKind, CircuitRequest, EventRequest, SeasonRequest, SessionRequest, TransmissionRequest, UploadedImage, PhotoCreditRequest,
} from '../models/admin.model';
import { AdminResource } from './admin-resource';
import { CATEGORY_KEYS } from '../models/admin-options';
import { toCategoryKeys } from '../models/category-keys';
import { rememberCategoryLabels } from '../models/import-labels';

/** The admin CRUD of docs/admin-api.md (fullap-api), one resource per section. */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin`;

  readonly categories = new AdminResource<AdminCategory, CategoryRequest>(this.http, 'categories');
  readonly circuits = new AdminResource<AdminCircuit, CircuitRequest>(this.http, 'circuits');
  readonly transmissions = new AdminResource<AdminTransmission, TransmissionRequest>(this.http, 'transmissions');
  readonly seasons = new AdminResource<AdminSeason, SeasonRequest>(this.http, 'seasons');
  readonly events = new AdminResource<AdminEvent, EventRequest>(this.http, 'events');
  readonly sessions = new AdminResource<AdminSession, SessionRequest>(this.http, 'sessions');

  setCategoryVisibility(id: string, visible: boolean): Observable<AdminCategory> {
    return this.http.patch<AdminCategory>(`${this.categories.url}/${id}/visibility`, { visible });
  }

  categoryKeys(): Observable<CategoryKey[]> {
    return this.http.get<CategoryKey[]>(`${this.categories.url}/keys`).pipe(
      catchError(err => err?.status === 404 ? this.keysFromFixedList() : throwError(() => err)),
      tap(keys => rememberCategoryLabels(keys)),
    );
  }

  /** Stand-in while the API has no /keys yet (fullap-api PR by Bond); drop it once that is live. */
  private keysFromFixedList(): Observable<CategoryKey[]> {
    return this.categories.list({ includeDeleted: true }).pipe(
      map(list => toCategoryKeys(CATEGORY_KEYS, list.map(c => c.categoryShort))),
    );
  }

  uploadImage(file: File): Observable<UploadedImage> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<UploadedImage>(`${this.url}/uploads/images`, form);
  }

  /** Stores the circuit's layout or photo and returns the circuit as saved; a photo goes with its credit. */
  uploadCircuitImage(id: string, kind: CircuitImageKind, file: File, credit?: PhotoCreditRequest): Observable<AdminCircuit> {
    const form = new FormData();
    form.append('file', file);
    if (credit) {
      form.append('photoCredit', credit.photoCredit);
      form.append('photoLicense', credit.photoLicense);
      if (credit.photoSourceUrl) form.append('photoSourceUrl', credit.photoSourceUrl);
    }
    return this.http.post<AdminCircuit>(`${this.circuits.url}/${id}/image`, form, { params: { kind } });
  }

  news(category: string | null, limit = 50): Observable<AdminNews[]> {
    const params: Record<string, string | number> = { limit };
    if (category) params['category'] = category;
    return this.http.get<AdminNews[]>(`${this.url}/news`, { params });
  }

  refreshNews(): Observable<{ totalCount: number; items: AdminNews[] }> {
    return this.http.post<{ totalCount: number; items: AdminNews[] }>(`${this.url}/news/refresh`, null);
  }
}
