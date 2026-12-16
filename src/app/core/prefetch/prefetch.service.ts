import { Injectable } from '@angular/core';
import { Observable, ReplaySubject, share } from 'rxjs';

/**
 * Starts a page's first requests from its route, while the page's own code is still downloading,
 * and hands each one to the page once. A page opened without the route (or opened twice) asks again.
 */
@Injectable({ providedIn: 'root' })
export class PrefetchService {
  private readonly pending = new Map<string, Observable<unknown>>();

  start<T>(key: string, request: Observable<T>): Observable<T> {
    // Keeps the answer, a failure included, so the page does not ask again.
    const shared = request.pipe(
      share({ connector: () => new ReplaySubject<T>(1), resetOnError: false, resetOnComplete: false, resetOnRefCountZero: false }),
    );
    shared.subscribe({ error: () => undefined });
    this.pending.set(key, shared);
    return shared;
  }

  take<T>(key: string, fallback: () => Observable<T>): Observable<T> {
    const early = this.pending.get(key) as Observable<T> | undefined;
    this.pending.delete(key);
    return early ?? fallback();
  }
}
