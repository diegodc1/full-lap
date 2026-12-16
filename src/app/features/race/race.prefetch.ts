import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { switchMap } from 'rxjs';
import { PrefetchService } from '../../core/prefetch/prefetch.service';
import { EventService } from '../../services/event.service';
import { SessionService } from '../../services/session.service';

export const raceEventKey = (slug: string) => `race-event:${slug}`;
export const raceSessionsKey = (slug: string) => `race-sessions:${slug}`;

/** Asks for the race and then its sessions while the page's code downloads; never holds the navigation. */
export const prefetchRace: ResolveFn<boolean> = route => {
  const slug = route.paramMap.get('slug') ?? '';
  const prefetch = inject(PrefetchService);
  const sessions = inject(SessionService);
  const event$ = prefetch.start(raceEventKey(slug), inject(EventService).getEventBySlug(slug));
  prefetch.start(raceSessionsKey(slug), event$.pipe(switchMap(event => sessions.getAllSessionsByEventId(event.id))));
  return true;
};
