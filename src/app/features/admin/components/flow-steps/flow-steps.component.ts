import { Component, input } from '@angular/core';

const STEPS = ['Buscar', 'Revisar', 'Confirmar'];

/** The three steps of a review, with the current one highlighted. */
@Component({
  selector: 'app-flow-steps',
  standalone: true,
  template: `
    <ol class="steps" aria-label="Etapas">
      @for (step of steps; track step; let i = $index) {
        <li [class.done]="i + 1 < current()" [class.current]="i + 1 === current()" [attr.aria-current]="i + 1 === current() ? 'step' : null">
          <span class="dot">@if (i + 1 < current()) { <i class="pi pi-check" aria-hidden="true"></i> } @else { {{ i + 1 }} }</span>
          <span class="name">{{ step }}</span>
        </li>
      }
    </ol>
  `,
  styles: `
    @use 'admin' as fl;
    .steps { display: flex; gap: 0.5rem; margin: 0; padding: 0; list-style: none; counter-reset: step; }
    li { display: flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0.9rem 0.4rem 0.4rem; border-radius: 999px; color: fl.$muted; background: fl.$card; @include fl.edge; }
    .dot { display: grid; place-items: center; width: 1.75rem; height: 1.75rem; border-radius: 50%; background: fl.$quiet; font-weight: 800; font-size: 0.85rem; }
    .name { font-weight: 700; }
    .done { color: fl.$text-soft; }
    .done .dot { background: fl.fade(fl.$success, 20%); color: fl.$success; }
    .current { color: fl.$text; background: fl.fade(fl.$accent, 16%); @include fl.edge(fl.$accent, 1.5px); }
    .current .dot { background: fl.$ink; color: #fff; }
    @media (max-width: 576px) { .steps { width: 100%; } li { flex: 1; justify-content: center; padding-right: 0.5rem; } .name { font-size: 0.85rem; } }
  `,
})
export class FlowStepsComponent {
  readonly current = input.required<1 | 2 | 3>();
  readonly steps = STEPS;
}
