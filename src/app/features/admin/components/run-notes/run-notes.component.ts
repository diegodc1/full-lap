import { Component, computed, input } from '@angular/core';
import { parseRunNotes, RunNoteKind } from '../../models/search-options';

const ICONS: Record<RunNoteKind, string> = {
  usage: 'pi pi-sparkles',
  discard: 'pi pi-exclamation-triangle',
  lock: 'pi pi-lock',
  info: 'pi pi-info-circle',
};

/** Displays run observations (tokens/cost, discards and cooldown locks). */
@Component({
  selector: 'app-run-notes',
  standalone: true,
  template: `
    @if (items().length > 0) {
      <ul class="notes" aria-label="Observações da rodada">
        @for (item of items(); track $index) {
          <li [class]="'note ' + item.kind">
            <i [class]="icon(item.kind)" aria-hidden="true"></i>
            <span>{{ item.text }}</span>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    @use 'admin' as fl;

    .notes {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      width: 100%;
      text-align: left;
    }

    .note {
      display: flex;
      align-items: flex-start;
      gap: 0.5rem;
      padding: 0.45rem 0.7rem;
      border-radius: fl.$radius-sm;
      background: fl.$raised;
      color: fl.$text-soft;
      font-size: 0.82rem;
      line-height: 1.35;
      overflow-wrap: anywhere;

      i {
        margin-top: 0.15rem;
        font-size: 0.85rem;
        color: fl.$accent;
      }

      &.lock i {
        color: fl.$amber;
      }

      &.discard i {
        color: fl.$danger;
      }

      &.usage i {
        color: fl.$success;
      }
    }
  `,
})
export class RunNotesComponent {
  readonly notes = input<string | null | undefined>(null);
  readonly items = computed(() => parseRunNotes(this.notes()));
  readonly icon = (kind: RunNoteKind) => ICONS[kind];
}
