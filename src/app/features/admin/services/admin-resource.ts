import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AdminRecord, DeleteResult } from '../models/admin.model';

export type ListFilter = Record<string, string | boolean | null | undefined>;

/** The same six calls every /api/admin/{resource} answers. */
export class AdminResource<T extends AdminRecord, R> {
  readonly url: string;

  constructor(private readonly http: HttpClient, resource: string) {
    this.url = `${environment.apiUrl}/admin/${resource}`;
  }

  list(filter: ListFilter = {}): Observable<T[]> {
    return this.http.get<T[]>(this.url, { params: toParams(filter) });
  }

  get(id: string): Observable<T> {
    return this.http.get<T>(`${this.url}/${id}`);
  }

  create(body: R): Observable<T> {
    return this.http.post<T>(this.url, body);
  }

  update(id: string, body: R): Observable<T> {
    return this.http.put<T>(`${this.url}/${id}`, body);
  }

  /** The API asks for confirm=true; with links to other records it hides instead of deleting. */
  remove(id: string): Observable<DeleteResult> {
    return this.http.delete<DeleteResult>(`${this.url}/${id}`, { params: { confirm: true } });
  }

  restore(id: string): Observable<T> {
    return this.http.post<T>(`${this.url}/${id}/restore`, null);
  }
}

function toParams(filter: ListFilter): HttpParams {
  return Object.entries(filter).reduce(
    (params, [key, value]) => (value == null || value === '' ? params : params.set(key, String(value))),
    new HttpParams()
  );
}
