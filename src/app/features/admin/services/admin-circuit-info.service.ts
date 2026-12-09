import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CircuitInfoField, CircuitInfoRun, CircuitProposal, WikidataCandidate } from '../models/circuit-info.model';

/** Circuit data read from Wikidata, Wikipedia and Commons, waiting for the admin's approval. */
@Injectable({ providedIn: 'root' })
export class AdminCircuitInfoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/circuits`;

  suggestions(circuitId: string): Observable<WikidataCandidate[]> {
    return this.http.get<WikidataCandidate[]>(`${this.url}/${circuitId}/wikidata-suggestions`);
  }

  fetch(circuitId: string): Observable<CircuitInfoRun> {
    return this.http.post<CircuitInfoRun>(`${this.url}/${circuitId}/info/fetch`, null);
  }

  fetchAll(): Observable<CircuitInfoRun> {
    return this.http.post<CircuitInfoRun>(`${this.url}/info/fetch-all`, null);
  }

  run(): Observable<CircuitInfoRun> {
    return this.http.get<CircuitInfoRun>(`${this.url}/info/run`);
  }

  pendingProposals(): Observable<CircuitProposal[]> {
    return this.http.get<CircuitProposal[]>(`${this.url}/info/proposals`, { params: { status: 'PENDING' } });
  }

  /** Without fields the API approves every change of the proposal. */
  approve(proposalId: string, fields: CircuitInfoField[] | null = null): Observable<void> {
    return this.http.post<void>(`${this.url}/info/proposals/${proposalId}/approve`, fields ? { fields } : null);
  }

  reject(proposalId: string): Observable<void> {
    return this.http.post<void>(`${this.url}/info/proposals/${proposalId}/reject`, null);
  }
}
