import { Component, computed, input } from '@angular/core';
import { ImportRunWarning } from '../../models/import.model';
import { categoryLabel } from '../../models/import-labels';
import { sourceLabel } from '../../models/search-options';

/** Highlighted alert block for empty-result or source warnings returned by a run. */
@Component({
  selector: 'app-run-warnings',
  standalone: true,
  template: `
    @if (items().length > 0) {
      <div class="warning-panel" role="status" [attr.aria-label]="'Avisos ' + subject()">
        <div class="warning-head">
          <i class="pi pi-exclamation-triangle" aria-hidden="true"></i>
          <span>{{ items().length === 1 ? 'Aviso ' + subject() : items().length + ' avisos ' + subject() }}</span>
        </div>
        <ul class="warning-list">
          @for (item of items(); track $index) {
            <li class="warning-item">
              <div class="warning-tags">
                @if (item.category) {
                  <span class="warning-tag">{{ categoryName(item.category) }}</span>
                }
                @if (item.source) {
                  <span class="warning-tag source">{{ sourceName(item.source) }}</span>
                }
              </div>
              <span class="warning-message">{{ item.message }}</span>
            </li>
          }
        </ul>
      </div>
    }
  `,
  styles: `
    @use 'admin' as fl;

    :host {
      display: block;
      width: 100%;
    }

    .warning-panel {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      padding: 0.75rem 0.9rem;
      border-radius: fl.$radius-md;
      background: fl.fade(fl.$amber, 14%);
      @include fl.edge(fl.fade(fl.$amber, 65%), 1.5px);
      text-align: left;
    }

    .warning-head {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      @include fl.label;
      color: fl.$amber;

      i {
        font-size: 0.85rem;
        color: fl.$amber;
      }
    }

    .warning-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }

    .warning-item {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      padding: 0.45rem 0.65rem;
      border-radius: fl.$radius-sm;
      background: fl.$card;
      @include fl.edge(fl.fade(fl.$amber, 35%));
    }

    .warning-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
    }

    .warning-tag {
      display: inline-flex;
      align-items: center;
      padding: 0.08rem 0.45rem;
      border-radius: 999px;
      background: fl.fade(fl.$amber, 18%);
      color: fl.$amber;
      font-size: 0.7rem;
      font-weight: 700;

      &.source {
        background: fl.$quiet;
        color: fl.$text-soft;
      }
    }

    .warning-message {
      color: fl.$text;
      font-size: 0.85rem;
      font-weight: 600;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }
  `,
})
export class RunWarningsComponent {
  readonly warnings = input<ImportRunWarning[] | null | undefined>(null);
  readonly subject = input('da busca');
  readonly items = computed(() => (this.warnings() ?? []).filter(w => Boolean(w?.message?.trim())));
  readonly categoryName = (code: string) => categoryLabel(code);
  readonly sourceName = (key: string) => sourceLabel(key);
}
