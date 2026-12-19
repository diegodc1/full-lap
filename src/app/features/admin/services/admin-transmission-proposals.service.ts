import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ProposalStatus, TransmissionProposal } from '../models/transmission-proposal.model';

/** Channels suggested by the AI and by YouTube for a session, waiting for the admin. */
@Injectable({ providedIn: 'root' })
export class AdminTransmissionProposalsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/transmission-proposals`;

  list(status: ProposalStatus = 'PENDING'): Observable<TransmissionProposal[]> {
    return this.http.get<TransmissionProposal[]>(this.url, { params: { status } });
  }

  approve(id: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/approve`, null);
  }

  reject(id: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/reject`, null);
  }
}
