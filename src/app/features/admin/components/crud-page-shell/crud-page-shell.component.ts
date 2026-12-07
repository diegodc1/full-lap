import { Component, input, output } from '@angular/core';
import { PageHeaderComponent } from '../page-header/page-header.component';

/** Frame of a list page: header with its "new" button, filters, the trash switch and the list. */
@Component({
  selector: 'app-crud-page-shell',
  standalone: true,
  imports: [PageHeaderComponent],
  template: `
    <div class="page">
      <app-page-header [title]="title()" [text]="text()">
        @if (newLabel()) {
          <button type="button" class="new" (click)="create.emit()"><i class="pi pi-plus" aria-hidden="true"></i>{{ newLabel() }}</button>
        }
      </app-page-header>

      <div class="bar">
        <ng-content select="[filters]" />
        <label class="trash">
          <input type="checkbox" [checked]="showDeleted()" (change)="toggle($event)" />
          <span>Mostrar a lixeira</span>
        </label>
      </div>

      <ng-content />
    </div>
  `,
  styles: `
    @use 'admin' as fl;
    .page { display: flex; flex-direction: column; gap: 1rem; }
    .new { @include fl.pill(fl.$ink, true); color: #fff; }
    i { color: inherit; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .trash { display: inline-flex; align-items: center; gap: 0.5rem; margin-left: auto; color: fl.$text-soft; font-size: 0.9rem; cursor: pointer; }
    .trash input { width: 1.1rem; height: 1.1rem; accent-color: fl.$ink; }
    @media (max-width: 640px) { .new { width: 100%; } .trash { margin-left: 0; } }
  `,
})
export class CrudPageShellComponent {
  readonly title = input.required<string>();
  readonly text = input('');
  readonly newLabel = input('');
  readonly showDeleted = input(false);
  readonly create = output<void>();
  readonly showDeletedChange = output<boolean>();

  toggle(event: Event): void {
    this.showDeletedChange.emit((event.target as HTMLInputElement).checked);
  }
}
