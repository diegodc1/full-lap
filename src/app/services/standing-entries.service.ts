import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { StandingEntry, StandingTable } from '../models/standing-entry.model';

const PATHS: Record<StandingTable, string> = {
  teams: 'standing-teams',
  manufacturers: 'standing-manufacturers',
};

/** Teams and manufacturers standings of a category's season, best placed first. */
@Injectable({ providedIn: 'root' })
export class StandingEntriesService {
  private readonly http = inject(HttpClient);

  getByCategoryAndSeason(table: StandingTable, categoryId: string, seasonId: string): Observable<StandingEntry[]> {
    const url = `${environment.apiUrl}/${PATHS[table]}/category/${categoryId}/season/${seasonId}`;
    return this.http.get<StandingEntry[]>(url).pipe(map(rows => [...rows].sort((a, b) => a.position - b.position)));
  }
}
