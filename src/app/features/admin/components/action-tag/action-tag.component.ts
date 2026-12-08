import { Component, computed, input } from '@angular/core';
import { ProposalAction } from '../../models/import.model';
import { ACTION_ICONS, ACTION_LABELS } from '../../models/import-labels';

/** Novo in green, Alterado in amber, Removido in red, with an icon. */
@Component({
  selector: 'app-action-tag',
  standalone: true,
  template: `<span class="tag" [class]="tone()"><i [class]="icon()" aria-hidden="true"></i>{{ label() }}</span>`,
  styles: `
    @use 'admin' as fl;
    .tag { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.3rem 0.6rem; border-radius: fl.$radius-sm; @include fl.label; white-space: nowrap; }
    .tag i { font-size: 0.75rem; }
    .new { color: fl.$success; background: fl.fade(fl.$success, 14%); }
    .changed { color: fl.$amber; background: fl.fade(fl.$amber, 14%); }
    .removed { color: fl.$danger; background: fl.fade(fl.$danger, 14%); }
  `,
})
export class ActionTagComponent {
  readonly action = input.required<ProposalAction>();
  readonly label = computed(() => ACTION_LABELS[this.action()] ?? this.action() ?? '');
  readonly icon = computed(() => ACTION_ICONS[this.action()] ?? 'pi pi-info-circle');
  readonly tone = computed(() => `tag ${(this.action() ?? '').toLowerCase()}`);
}
