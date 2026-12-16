import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Circuit, CircuitSummary } from '../models/circuit.model';
import { RaceWeekEventRes } from '../models/event.model';
import {environment} from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CircuitService {
  private apiUrl = `${environment.apiUrl}/circuits`;

constructor(private http: HttpClient) { }

  getCircuitSummaries(): Observable<CircuitSummary[]> {
    return this.http.get<CircuitSummary[]>(this.apiUrl, { params: { view: 'summary' } });
  }

  getCircuitById(id: string): Observable<Circuit> {
    return this.http.get<Circuit>(`${this.apiUrl}/${id}`);
  }

  getCircuitBySlug(slug: string): Observable<Circuit> {
    return this.http.get<Circuit>(`${this.apiUrl}/slug/${encodeURIComponent(slug)}`);
  }

  getUpcomingEvents(id: string, limit = 5): Observable<RaceWeekEventRes[]> {
    return this.http.get<RaceWeekEventRes[]>(`${this.apiUrl}/${encodeURIComponent(id)}/events/upcoming`, { params: { limit } });
  }

  createCircuit(event: Event): Observable<Circuit> {
    return this.http.post<Circuit>(this.apiUrl, event);
  }

  updateCircuit(id: string, event: Event): Observable<Circuit> {
    return this.http.put<Circuit>(`${this.apiUrl}/${id}`, event);
  }

  deleteCircuit(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
