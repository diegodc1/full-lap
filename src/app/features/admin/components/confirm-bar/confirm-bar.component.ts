import { Component, input, output } from '@angular/core';
import { ReviewStats } from '../../models/review';

/** Sticks to the bottom while there are picks: the tally, undo all, and Confirmar. */
@Component({
  selector: 'app-confirm-bar',
  standalone: true,
  template: `
    <div class="bar" role="region" aria-label="Decisões a gravar">
      <div class="tally">
        <span class="approving"><i class="pi pi-check-circle" aria-hidden="true"></i>{{ stats().approving }} para aprovar</span>
        <span class="rejecting"><i class="pi pi-times-circle" aria-hidden="true"></i>{{ stats().rejecting }} para rejeitar</span>
        <span class="left">{{ stats().total - picked() }} sem decisão</span>
      </div>
      <button type="button" class="undo" [disabled]="saving()" (click)="undo.emit()"><i class="pi pi-undo" aria-hidden="true"></i>Desfazer tudo</button>
      <button type="button" class="confirm" [disabled]="saving()" (click)="confirm.emit()">
        <i [class]="saving() ? 'pi pi-spin pi-spinner' : 'pi pi-check'" aria-hidden="true"></i>Confirmar ({{ picked() }})
      </button>
    </div>
  `,
  styles: `
    @use 'admin' as fl;
    @use 'theme' as site;
    $page-margin: calc(max(0px, (100% - #{site.$container}) / 2) + 1.5rem);

    // Fixed, not sticky: at the end of the page the footer pushes a sticky bar up, under the site's
    // sticky header (z-index 100), which then hides half of it and takes the click on Confirmar.
    :host { position: fixed; z-index: 101; bottom: 1rem; left: calc(#{$page-margin} + #{fl.$side-width} + #{fl.$shell-gap}); right: $page-margin; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; padding: 0.75rem 0.75rem 0.75rem 1.25rem; border-radius: fl.$radius-lg;
      background: fl.$raised; box-shadow: 0 10px 30px rgba(#000, 0.45), inset 0 0 0 1px fl.$accent; }
    .tally { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; margin-right: auto; font-weight: 800; }
    .tally i { margin-right: 0.35rem; }
    .approving { color: fl.$success; }
    .rejecting { color: fl.$danger; }
    .left { color: fl.$muted; font-weight: 600; }
    .undo { @include fl.pill(fl.$text-soft); box-shadow: none; }
    .undo i, .confirm i { color: inherit; }
    .confirm { @include fl.pill(fl.$ink, true); color: #fff; min-height: 3rem; padding: 0 1.75rem; }
    @media (max-width: fl.$shell-stacked) {
      :host { left: 1.5rem; right: 1.5rem; }
    }
    @media (max-width: 576px) {
      :host { bottom: 0.5rem; }
      .bar { padding: 0.75rem; }
      .tally { width: 100%; }
      button { flex: 1; }
    }
    @include site.phone {
      :host { left: 1rem; right: 1rem; bottom: calc(5rem + env(safe-area-inset-bottom)); }
    }
  `,
})
export class ConfirmBarComponent {
  readonly stats = input.required<ReviewStats>();
  readonly picked = input.required<number>();
  readonly saving = input(false);
  readonly confirm = output<void>();
  readonly undo = output<void>();
}
