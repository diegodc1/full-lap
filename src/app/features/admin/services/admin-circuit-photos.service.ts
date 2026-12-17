import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CircuitPhotoProposal } from '../models/circuit-photo.model';

/** Photo options found on Wikimedia Commons, waiting for the admin to pick one per circuit. */
@Injectable({ providedIn: 'root' })
export class AdminCircuitPhotosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/circuit-photos`;

  pending(): Observable<CircuitPhotoProposal[]> {
    return this.http.get<CircuitPhotoProposal[]>(this.url);
  }

  searchOthers(id: string): Observable<CircuitPhotoProposal> {
    return this.http.post<CircuitPhotoProposal>(`${this.url}/${id}/search-others`, null);
  }

  approve(id: string, fileName: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/approve`, { fileName });
  }

  discard(id: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/discard`, null);
  }
}
