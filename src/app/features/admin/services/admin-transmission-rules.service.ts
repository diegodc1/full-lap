import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { TransmissionRule, TransmissionRuleRequest } from '../models/transmission-rule.model';

/** Channels that apply by themselves to the future sessions of a category and season. */
@Injectable({ providedIn: 'root' })
export class AdminTransmissionRulesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/transmission-rules`;

  list(): Observable<TransmissionRule[]> {
    return this.http.get<TransmissionRule[]>(this.url);
  }

  create(body: TransmissionRuleRequest): Observable<TransmissionRule> {
    return this.http.post<TransmissionRule>(this.url, body);
  }

  update(id: string, body: TransmissionRuleRequest): Observable<TransmissionRule> {
    return this.http.put<TransmissionRule>(`${this.url}/${id}`, body);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
