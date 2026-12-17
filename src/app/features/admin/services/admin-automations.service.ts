import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AutomationJob, AutomationJobInfo, AutomationRun, CategoryAutomations, Page, RunFilter,
} from '../models/automation.model';

export const RUNS_PAGE_SIZE = 20;

/** The scheduled jobs of the API: their runs, and which categories each one works on. */
@Injectable({ providedIn: 'root' })
export class AdminAutomationsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/admin/automations`;

  jobs(): Observable<AutomationJobInfo[]> {
    return this.http.get<AutomationJobInfo[]>(`${this.url}/jobs`);
  }

  runs(filter: RunFilter): Observable<Page<AutomationRun>> {
    const params: Record<string, string | number> = { page: filter.page, size: RUNS_PAGE_SIZE };
    if (filter.job) params['job'] = filter.job;
    if (filter.category) params['category'] = filter.category;
    if (filter.onlyErrors) params['status'] = 'ERROR';
    return this.http.get<Page<AutomationRun>>(`${this.url}/runs`, { params });
  }

  categories(): Observable<CategoryAutomations[]> {
    return this.http.get<CategoryAutomations[]>(`${this.url}/categories`);
  }

  setEnabled(category: string, job: AutomationJob, enabled: boolean): Observable<void> {
    return this.http.put<void>(`${this.url}/categories/${encodeURIComponent(category)}/${job}`, { enabled });
  }

  /** Without a category the job runs for every category it supports. */
  run(job: AutomationJob, category: string | null = null): Observable<{ runId: string }> {
    return this.http.post<{ runId: string }>(`${this.url}/run`, category ? { job, category } : { job });
  }

  runCircuitPhotos(circuitIds: string[]): Observable<{ runId: string }> {
    return this.http.post<{ runId: string }>(`${this.url}/run`, { job: 'CIRCUIT_PHOTOS', circuitIds });
  }
}
