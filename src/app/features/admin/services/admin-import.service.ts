import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ImportRun, Proposal } from '../models/import.model';

@Injectable({ providedIn: 'root' })
export class AdminImportService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/imports`;

  runs(): Observable<ImportRun[]> {
    return this.http.get<ImportRun[]>(`${this.url}/runs`);
  }

  runNow(): Observable<ImportRun> {
    return this.http.post<ImportRun>(`${this.url}/run`, null);
  }

  pendingProposals(): Observable<Proposal[]> {
    return this.http.get<Proposal[]>(`${this.url}/proposals`, { params: { status: 'PENDING' } });
  }

  approve(id: string, name?: string): Observable<void> {
    return this.http.post<void>(`${this.url}/proposals/${id}/approve`, name ? { name } : null);
  }

  reject(id: string): Observable<void> {
    return this.http.post<void>(`${this.url}/proposals/${id}/reject`, null);
  }

  approveAll(ids: string[]): Observable<void> {
    return this.http.post<void>(`${this.url}/proposals/approve`, { ids });
  }

  rejectAll(ids: string[]): Observable<void> {
    return this.http.post<void>(`${this.url}/proposals/reject`, { ids });
  }
}
