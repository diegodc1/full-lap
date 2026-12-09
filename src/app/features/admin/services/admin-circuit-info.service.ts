import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CircuitInfoField, CircuitInfoRun, CircuitProposal, WikidataCandidate } from '../models/circuit-info.model';
import {
  CircuitFact, CircuitFactRequest, CircuitWinner, CircuitWinnerRequest, FactSuggestions,
} from '../models/circuit-content.model';

/** Circuit data read from Wikidata, Wikipedia and Commons, and the curiosities and winners the admin keeps. */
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

  facts(circuitId: string): Observable<CircuitFact[]> {
    return this.http.get<CircuitFact[]>(`${this.url}/${circuitId}/facts`);
  }

  createFact(circuitId: string, body: CircuitFactRequest): Observable<CircuitFact> {
    return this.http.post<CircuitFact>(`${this.url}/${circuitId}/facts`, body);
  }

  updateFact(circuitId: string, factId: string, body: CircuitFactRequest): Observable<CircuitFact> {
    return this.http.put<CircuitFact>(`${this.url}/${circuitId}/facts/${factId}`, body);
  }

  /** The API wants every id of the circuit, in the new order. */
  orderFacts(circuitId: string, ids: string[]): Observable<CircuitFact[]> {
    return this.http.put<CircuitFact[]>(`${this.url}/${circuitId}/facts/order`, { ids });
  }

  deleteFact(circuitId: string, factId: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${circuitId}/facts/${factId}`);
  }

  /** Nothing is stored: the admin accepts each suggestion as a new curiosity. */
  suggestFacts(circuitId: string): Observable<FactSuggestions> {
    return this.http.post<FactSuggestions>(`${this.url}/${circuitId}/facts/suggestions`, null);
  }

  winners(circuitId: string): Observable<CircuitWinner[]> {
    return this.http.get<CircuitWinner[]>(`${this.url}/${circuitId}/winners`);
  }

  createWinner(circuitId: string, body: CircuitWinnerRequest): Observable<CircuitWinner> {
    return this.http.post<CircuitWinner>(`${this.url}/${circuitId}/winners`, body);
  }

  updateWinner(circuitId: string, winnerId: string, body: CircuitWinnerRequest): Observable<CircuitWinner> {
    return this.http.put<CircuitWinner>(`${this.url}/${circuitId}/winners/${winnerId}`, body);
  }

  deleteWinner(circuitId: string, winnerId: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${circuitId}/winners/${winnerId}`);
  }
}
