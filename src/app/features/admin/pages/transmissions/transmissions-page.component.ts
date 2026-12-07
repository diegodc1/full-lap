import { Component, computed, inject } from '@angular/core';
import { CrudPageShellComponent } from '../../components/crud-page-shell/crud-page-shell.component';
import { FormDialogComponent } from '../../components/form-dialog/form-dialog.component';
import { RecordListComponent } from '../../components/record-list/record-list.component';
import { AdminTransmission, TransmissionRequest } from '../../models/admin.model';
import { transmissionRow } from '../../models/admin-rows';
import { AdminApiService } from '../../services/admin-api.service';
import { CrudPage } from '../crud-page';
import { TransmissionFormComponent } from './transmission-form.component';

@Component({
  selector: 'app-transmissions-page',
  standalone: true,
  imports: [CrudPageShellComponent, FormDialogComponent, RecordListComponent, TransmissionFormComponent],
  template: `
    <app-crud-page-shell title="Transmissões" newLabel="Nova transmissão" [showDeleted]="showDeleted()"
      text="Canais e plataformas que passam as sessões. Cada sessão aponta para as suas."
      (create)="openNew()" (showDeletedChange)="toggleDeleted($event)">
      <app-record-list [rows]="rows()" [loading]="loading()" emptyTitle="Nenhuma transmissão" (act)="act($event)" />
    </app-crud-page-shell>

    <app-form-dialog [header]="editing() ? 'Editar transmissão' : 'Nova transmissão'" [(visible)]="formOpen">
      @if (formOpen()) {
        <app-transmission-form [value]="editing()" [saving]="saving()" (save)="save($event)" (cancel)="formOpen.set(false)" />
      }
    </app-form-dialog>
  `,
})
export class TransmissionsPageComponent extends CrudPage<AdminTransmission, TransmissionRequest> {
  protected readonly resource = inject(AdminApiService).transmissions;
  protected readonly noun = 'transmissão';

  readonly rows = computed(() =>
    [...this.items()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).map(transmissionRow)
  );

  protected nameOf(t: AdminTransmission): string {
    return t.name;
  }
}
