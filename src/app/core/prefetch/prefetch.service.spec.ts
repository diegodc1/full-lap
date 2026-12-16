import { TestBed } from '@angular/core/testing';
import { Subject, defer, of, throwError } from 'rxjs';
import { PrefetchService } from './prefetch.service';

describe('PrefetchService', () => {
  let prefetch: PrefetchService;

  beforeEach(() => (prefetch = TestBed.inject(PrefetchService)));

  it('fires the request at once and hands its answer to the page once', () => {
    const response$ = new Subject<string>();
    let fired = 0;
    prefetch.start('race:x', defer(() => (fired++, response$)));
    expect(fired).toBe(1);

    response$.next('event');
    response$.complete();
    const fallback = jasmine.createSpy('fallback').and.returnValue(of('fresh'));
    const received: string[] = [];
    prefetch.take<string>('race:x', fallback).subscribe(v => received.push(v));
    prefetch.take<string>('race:x', fallback).subscribe(v => received.push(v));

    expect(received).toEqual(['event', 'fresh']);
    expect(fallback).toHaveBeenCalledTimes(1);
  });

  it('passes an early failure on to the page without asking again', () => {
    let fired = 0;
    prefetch.start('race:x', defer(() => (fired++, throwError(() => new Error('404')))));
    let error: unknown;
    prefetch.take('race:x', () => of('fresh')).subscribe({ error: e => (error = e) });
    expect((error as Error).message).toBe('404');
    expect(fired).toBe(1);
  });
});
