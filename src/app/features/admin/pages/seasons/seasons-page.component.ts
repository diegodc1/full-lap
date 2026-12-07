import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { CrudPageShellComponent } from '../../components/crud-page-shell/crud-page-shell.component';
import { FormDialogComponent } from '../../components/form-dialog/form-dialog.component';
import { RecordListComponent } from '../../components/record-list/record-list.component';
import { AdminSeason, Ref, SeasonRequest } from '../../models/admin.model';
import { seasonRow } from '../../models/admin-rows';
import { AdminApiService } from '../../services/admin-api.service';
import { ListFilter } from '../../services/admin-resource';
import { CrudPage } from '../crud-page';
import { SeasonFormComponent } from './season-form.component';

@Component({
  selector: 'app-seasons-page',
  standalone: true,
  imports: [FormsModule, SelectModule, CrudPageShellComponent, FormDialogComponent, RecordListComponent, SeasonFormComponent],
  template: `
    <app-crud-page-shell title="Temporadas" newLabel="Nova temporada" [showDeleted]="showDeleted()"
      text="O ano de cada categoria. Eventos e classificação pertencem a uma temporada."
      (create)="openNew()" (showDeletedChange)="toggleDeleted($event)">
      <p-select filters [options]="categories()" optionLabel="name" optionValue="id" [ngModel]="categoryId()"
        (ngModelChange)="pickCategory($event)" placeholder="Todas as categorias" [showClear]="true"
        ariaLabel="Filtrar por categoria" [style]="{ minWidth: '14rem' }" />
      <app-record-list [rows]="rows()" [loading]="loading()" emptyTitle="Nenhuma temporada" (act)="act($event)" />
    </app-crud-page-shell>

    <app-form-dialog [header]="editing() ? 'Editar temporada' : 'Nova temporada'" [(visible)]="formOpen">
      @if (formOpen()) {
        <app-season-form [value]="editing()" [categories]="categories()" [categoryId]="categoryId()" [saving]="saving()"
          (save)="save($event)" (cancel)="formOpen.set(false)" />
      }
    </app-form-dialog>
  `,
})
export class SeasonsPageComponent extends CrudPage<AdminSeason, SeasonRequest> implements OnInit {
  private readonly api = inject(AdminApiService);
  protected readonly resource = this.api.seasons;
  protected readonly noun = 'temporada';

  readonly categories = signal<Ref[]>([]);
  readonly categoryId = signal<string | null>(null);
  readonly rows = computed(() =>
    [...this.items()].sort((a, b) => b.year - a.year || a.name.localeCompare(b.name, 'pt-BR')).map(seasonRow)
  );

  override ngOnInit(): void {
    super.ngOnInit();
    this.api.categories.list().subscribe({ next: list => this.categories.set(list), error: err => this.fail(err) });
  }

  pickCategory(id: string | null): void {
    this.categoryId.set(id);
    this.load();
  }

  protected override filter(): ListFilter {
    return { categoryId: this.categoryId() };
  }

  protected nameOf(s: AdminSeason): string {
    return s.name;
  }
}
