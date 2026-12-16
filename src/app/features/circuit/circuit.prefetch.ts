import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { of, switchMap } from 'rxjs';
import { PrefetchService } from '../../core/prefetch/prefetch.service';
import { CircuitService } from '../../services/circuit.service';

export const circuitKey = (slug: string) => `circuit:${slug}`;
export const circuitUpcomingKey = (slug: string) => `circuit-upcoming:${slug}`;

/** Asks for the circuit and then its next races while the page's code downloads; never holds the navigation. */
export const prefetchCircuit: ResolveFn<boolean> = route => {
  const slug = route.paramMap.get('slug') ?? '';
  const prefetch = inject(PrefetchService);
  const circuits = inject(CircuitService);
  const circuit$ = prefetch.start(circuitKey(slug), circuits.getCircuitBySlug(slug));
  const upcoming$ = circuit$.pipe(switchMap(circuit => (circuit.id ? circuits.getUpcomingEvents(circuit.id) : of([]))));
  prefetch.start(circuitUpcomingKey(slug), upcoming$);
  return true;
};
