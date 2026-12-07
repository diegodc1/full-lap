import { Component, input, output } from '@angular/core';
import { SkeletonModule } from 'primeng/skeleton';
import { EmptyStateComponent } from '../empty-state/empty-state.component';

export interface RowTag {
  label: string;
  tone?: 'ok' | 'warn' | 'muted';
}

export interface RowButton {
  action: string;
  icon: string;
  label: string;
}

export interface RecordRow {
  id: string;
  title: string;
  subtitle?: string;
  image?: string | null;
  color?: string | null;
  tags?: RowTag[];
  deleted?: boolean;
  buttons?: RowButton[];
}

export interface RowAction {
  action: string;
  id: string;
}

/** One list for every admin resource: a row per record, its tags and its actions. */
@Component({
  selector: 'app-record-list',
  standalone: true,
  imports: [SkeletonModule, EmptyStateComponent],
  templateUrl: './record-list.component.html',
  styleUrl: './record-list.component.scss',
})
export class RecordListComponent {
  readonly rows = input.required<RecordRow[]>();
  readonly loading = input(false);
  readonly emptyTitle = input('Nada cadastrado ainda');
  readonly emptyText = input('');
  readonly act = output<RowAction>();

  emit(action: string, id: string): void {
    this.act.emit({ action, id });
  }
}
