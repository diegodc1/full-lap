import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DecideRequest, ImportCategory, ImportRun, Proposal } from '../models/import.model';

@Injectable({ providedIn: 'root' })
export class AdminImportService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/imports`;

  categories(): Observable<ImportCategory[]> {
    return this.http.get<ImportCategory[]>(`${this.url}/categories`);
  }

  runs(): Observable<ImportRun[]> {
    return this.http.get<ImportRun[]>(`${this.url}/runs`);
  }

  run(categories: string[]): Observable<ImportRun> {
    return this.http.post<ImportRun>(`${this.url}/run`, { categories });
  }

  pendingProposals(): Observable<Proposal[]> {
    return this.http.get<Proposal[]>(`${this.url}/proposals`, { params: { status: 'PENDING' } });
  }

  decide(body: DecideRequest): Observable<void> {
    return this.http.post<void>(`${this.url}/proposals/decide`, body);
  }
}
