import { Component, computed, inject } from '@angular/core';
import { CrudPageShellComponent } from '../../components/crud-page-shell/crud-page-shell.component';
import { FormDialogComponent } from '../../components/form-dialog/form-dialog.component';
import { RecordListComponent } from '../../components/record-list/record-list.component';
import { AdminCircuit, CircuitRequest } from '../../models/admin.model';
import { circuitRow } from '../../models/admin-rows';
import { AdminApiService } from '../../services/admin-api.service';
import { CrudPage } from '../crud-page';
import { CircuitFormComponent } from './circuit-form.component';

@Component({
  selector: 'app-circuits-page',
  standalone: true,
  imports: [CrudPageShellComponent, FormDialogComponent, RecordListComponent, CircuitFormComponent],
  template: `
    <app-crud-page-shell title="Circuitos" newLabel="Novo circuito" [showDeleted]="showDeleted()"
      text="Pistas usadas nos eventos: país, extensão, curvas, traçado e foto."
      (create)="openNew()" (showDeletedChange)="toggleDeleted($event)">
      <app-record-list [rows]="rows()" [loading]="loading()" emptyTitle="Nenhum circuito" (act)="act($event)" />
    </app-crud-page-shell>

    <app-form-dialog [header]="editing() ? 'Editar circuito' : 'Novo circuito'" [(visible)]="formOpen">
      @if (formOpen()) {
        <app-circuit-form [value]="editing()" [saving]="saving()" (save)="save($event)" (cancel)="formOpen.set(false)"
          (imageSaved)="replace($event)" />
      }
    </app-form-dialog>
  `,
})
export class CircuitsPageComponent extends CrudPage<AdminCircuit, CircuitRequest> {
  protected readonly resource = inject(AdminApiService).circuits;
  protected readonly noun = 'circuito';

  readonly rows = computed(() =>
    [...this.items()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).map(circuitRow)
  );

  protected nameOf(c: AdminCircuit): string {
    return c.name;
  }
}
