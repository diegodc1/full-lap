import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CrudPageShellComponent } from '../../components/crud-page-shell/crud-page-shell.component';
import { FormDialogComponent } from '../../components/form-dialog/form-dialog.component';
import { RecordListComponent } from '../../components/record-list/record-list.component';
import { AdminEvent, AdminSession, Ref, SessionRequest } from '../../models/admin.model';
import { sessionRow } from '../../models/admin-rows';
import { AdminApiService } from '../../services/admin-api.service';
import { ListFilter } from '../../services/admin-resource';
import { CrudPage } from '../crud-page';
import { SessionFormComponent } from './session-form.component';

/** The sessions of one event, opened from its row on the events page. */
@Component({
  selector: 'app-event-sessions-page',
  standalone: true,
  imports: [RouterLink, CrudPageShellComponent, FormDialogComponent, RecordListComponent, SessionFormComponent],
  template: `
    <a routerLink="/admin/eventos" class="back"><i class="pi pi-arrow-left" aria-hidden="true"></i>Eventos</a>
    <app-crud-page-shell [title]="event()?.name ?? 'Sessões'" newLabel="Nova sessão" [showDeleted]="showDeleted()"
      [text]="subtitle()" (create)="openNew()" (showDeletedChange)="toggleDeleted($event)">
      <app-record-list [rows]="rows()" [loading]="loading()" emptyTitle="Nenhuma sessão"
        emptyText="Crie os treinos, a classificação e a corrida deste evento." (act)="act($event)" />
    </app-crud-page-shell>

    <app-form-dialog [header]="editing() ? 'Editar sessão' : 'Nova sessão'" [(visible)]="formOpen">
      @if (formOpen()) {
        <app-session-form [value]="editing()" [eventId]="id" [transmissions]="transmissions()" [saving]="saving()"
          (save)="save($event)" (cancel)="formOpen.set(false)" />
      }
    </app-form-dialog>
  `,
  styles: `
    @use 'admin' as fl;
    :host { display: flex; flex-direction: column; gap: 0.75rem; }
    .back { display: inline-flex; align-items: center; gap: 0.4rem; align-self: flex-start; color: fl.$accent; font-weight: 700; text-decoration: none; }
  `,
})
export class EventSessionsPageComponent extends CrudPage<AdminSession, SessionRequest> implements OnInit {
  private readonly api = inject(AdminApiService);
  protected readonly resource = this.api.sessions;
  protected readonly noun = 'sessão';

  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  readonly event = signal<AdminEvent | null>(null);
  readonly transmissions = signal<Ref[]>([]);
  readonly rows = computed(() => [...this.items()].sort((a, b) => a.datetime.localeCompare(b.datetime)).map(sessionRow));
  readonly subtitle = computed(() => {
    const e = this.event();
    return e ? `Sessões de ${[e.category?.name, e.season?.name].filter(Boolean).join(' · ')}. Horários de Brasília.` : '';
  });

  override ngOnInit(): void {
    super.ngOnInit();
    this.api.events.get(this.id).subscribe({ next: e => this.event.set(e), error: err => this.fail(err) });
    this.api.transmissions.list().subscribe({ next: list => this.transmissions.set(list), error: err => this.fail(err) });
  }

  protected override filter(): ListFilter {
    return { eventId: this.id };
  }

  protected nameOf(s: AdminSession): string {
    return s.name;
  }
}
