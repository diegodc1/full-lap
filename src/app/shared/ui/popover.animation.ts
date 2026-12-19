import { animate, style, transition, trigger } from '@angular/animations';

export const popover = trigger('popover', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(-0.5rem)' }),
    animate('150ms ease-out', style({ opacity: 1, transform: 'none' })),
  ]),
  transition(':leave', [animate('100ms ease-in', style({ opacity: 0 }))]),
]);
