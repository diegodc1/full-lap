import { Component, computed, inject } from '@angular/core';
import { CrudPageShellComponent } from '../../components/crud-page-shell/crud-page-shell.component';
import { FormDialogComponent } from '../../components/form-dialog/form-dialog.component';
import { RecordListComponent } from '../../components/record-list/record-list.component';
import { AdminCategory, CategoryRequest } from '../../models/admin.model';
import { byOrder, categoryRow } from '../../models/admin-rows';
import { AdminApiService } from '../../services/admin-api.service';
import { CrudPage } from '../crud-page';
import { CategoryFormComponent } from './category-form.component';

@Component({
  selector: 'app-categories-page',
  standalone: true,
  imports: [CrudPageShellComponent, FormDialogComponent, RecordListComponent, CategoryFormComponent],
  template: `
    <app-crud-page-shell title="Categorias" newLabel="Nova categoria" [showDeleted]="showDeleted()"
      text="O que aparece no site e no app: nome, foto do card, cores, ordem e as fontes da busca de calendário."
      (create)="openNew()" (showDeletedChange)="toggleDeleted($event)">
      <app-record-list [rows]="rows()" [loading]="loading()" emptyTitle="Nenhuma categoria" (act)="act($event)" />
    </app-crud-page-shell>

    <app-form-dialog [header]="editing() ? 'Editar categoria' : 'Nova categoria'" [(visible)]="formOpen">
      @if (formOpen()) {
        <app-category-form [value]="editing()" [nextOrder]="nextOrder()" [saving]="saving()"
          (save)="save($event)" (cancel)="formOpen.set(false)" />
      }
    </app-form-dialog>
  `,
})
export class CategoriesPageComponent extends CrudPage<AdminCategory, CategoryRequest> {
  private readonly api = inject(AdminApiService);
  protected readonly resource = this.api.categories;
  protected readonly noun = 'categoria';

  readonly rows = computed(() => [...this.items()].sort(byOrder).map(categoryRow));
  readonly nextOrder = computed(() => Math.max(0, ...this.items().map(c => c.displayOrder)) + 1);

  protected nameOf(c: AdminCategory): string {
    return c.name;
  }

  protected override extraAction(action: string, c: AdminCategory): void {
    if (action === 'visibility') this.toggleVisibility(c);
  }

  private toggleVisibility(c: AdminCategory): void {
    this.api.setCategoryVisibility(c.id, !c.visible).subscribe({
      next: updated => {
        this.replace(updated);
        this.notify('success', updated.visible ? 'Visível para os usuários' : 'Oculta para os usuários', updated.name);
      },
      error: err => this.fail(err),
    });
  }
}
