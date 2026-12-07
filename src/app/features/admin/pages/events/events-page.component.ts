import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { SelectModule } from 'primeng/select';
import { CrudPageShellComponent } from '../../components/crud-page-shell/crud-page-shell.component';
import { FormDialogComponent } from '../../components/form-dialog/form-dialog.component';
import { RecordListComponent } from '../../components/record-list/record-list.component';
import { AdminEvent, AdminSeason, EventRequest, Ref } from '../../models/admin.model';
import { eventRow } from '../../models/admin-rows';
import { AdminApiService } from '../../services/admin-api.service';
import { ListFilter } from '../../services/admin-resource';
import { CrudPage } from '../crud-page';
import { EventFormComponent } from './event-form.component';

@Component({
  selector: 'app-events-page',
  standalone: true,
  imports: [FormsModule, SelectModule, CrudPageShellComponent, FormDialogComponent, RecordListComponent, EventFormComponent],
  template: `
    <app-crud-page-shell title="Eventos e sessões" newLabel="Novo evento" [showDeleted]="showDeleted()"
      text="Cada fim de semana de corrida. Abra as sessões de um evento para editar treinos, classificação e corrida."
      (create)="openNew()" (showDeletedChange)="toggleDeleted($event)">
      <p-select filters [options]="categories()" optionLabel="name" optionValue="id" [ngModel]="categoryId()"
        (ngModelChange)="pickCategory($event)" placeholder="Todas as categorias" [showClear]="true"
        ariaLabel="Filtrar por categoria" [style]="{ minWidth: '14rem' }" />
      <p-select filters [options]="filterSeasons()" optionLabel="name" optionValue="id" [ngModel]="seasonId()"
        (ngModelChange)="pickSeason($event)" placeholder="Todas as temporadas" [showClear]="true"
        [disabled]="!categoryId()" ariaLabel="Filtrar por temporada" [style]="{ minWidth: '14rem' }" />
      <app-record-list [rows]="rows()" [loading]="loading()" emptyTitle="Nenhum evento"
        emptyText="Escolha outra categoria ou temporada, ou crie um evento." (act)="act($event)" />
    </app-crud-page-shell>

    <app-form-dialog [header]="editing() ? 'Editar evento' : 'Novo evento'" [(visible)]="formOpen">
      @if (formOpen()) {
        <app-event-form [value]="editing()" [categories]="categories()" [seasons]="seasons()" [circuits]="circuits()"
          [categoryId]="categoryId()" [saving]="saving()" (save)="save($event)" (cancel)="formOpen.set(false)" />
      }
    </app-form-dialog>
  `,
})
export class EventsPageComponent extends CrudPage<AdminEvent, EventRequest> implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly router = inject(Router);
  protected readonly resource = this.api.events;
  protected readonly noun = 'evento';

  readonly categories = signal<Ref[]>([]);
  readonly seasons = signal<AdminSeason[]>([]);
  readonly circuits = signal<Ref[]>([]);
  readonly categoryId = signal<string | null>(null);
  readonly seasonId = signal<string | null>(null);

  readonly filterSeasons = computed(() => this.seasons().filter(s => s.category?.id === this.categoryId()));
  readonly rows = computed(() =>
    [...this.items()].sort((a, b) => b.dateInitial.localeCompare(a.dateInitial)).map(eventRow)
  );

  override ngOnInit(): void {
    super.ngOnInit();
    forkJoin({ categories: this.api.categories.list(), seasons: this.api.seasons.list(), circuits: this.api.circuits.list() })
      .subscribe({
        next: ({ categories, seasons, circuits }) => {
          this.categories.set(categories);
          this.seasons.set(seasons);
          this.circuits.set(circuits);
        },
        error: err => this.fail(err),
      });
  }

  pickCategory(id: string | null): void {
    this.categoryId.set(id);
    this.seasonId.set(null);
    this.load();
  }

  pickSeason(id: string | null): void {
    this.seasonId.set(id);
    this.load();
  }

  protected override filter(): ListFilter {
    return { categoryId: this.categoryId(), seasonId: this.seasonId() };
  }

  protected override extraAction(action: string, e: AdminEvent): void {
    if (action === 'sessions') this.router.navigate(['/admin/eventos', e.id, 'sessoes']);
  }

  protected nameOf(e: AdminEvent): string {
    return e.name;
  }
}
