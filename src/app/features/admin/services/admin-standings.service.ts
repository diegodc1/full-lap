import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { RunStandingsRequest, StandingProposal, StandingsReader, StandingsRunResult } from '../models/standings.model';

/** Standings read from the official sites, waiting for the admin's approval. */
@Injectable({ providedIn: 'root' })
export class AdminStandingsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/standings`;

  pendingProposals(): Observable<StandingProposal[]> {
    return this.http.get<StandingProposal[]>(`${this.url}/proposals`, { params: { status: 'PENDING' } });
  }

  readers(): Observable<StandingsReader[]> {
    return this.http.get<StandingsReader[]>(`${this.url}/readers`);
  }

  run(request: RunStandingsRequest = {}): Observable<StandingsRunResult> {
    return this.http.post<StandingsRunResult>(`${this.url}/run`, request);
  }

  approve(id: string): Observable<void> {
    return this.http.post<void>(`${this.url}/proposals/${id}/approve`, null);
  }

  reject(id: string): Observable<void> {
    return this.http.post<void>(`${this.url}/proposals/${id}/reject`, null);
  }
}
