import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { FormDialogComponent } from '../../components/form-dialog/form-dialog.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { RecordListComponent, RowAction } from '../../components/record-list/record-list.component';
import { AdminCategory, AdminTransmission } from '../../models/admin.model';
import { ruleError } from '../../models/run-error';
import { linkedMessage, ruleRow, ruleTitle, TransmissionRule, TransmissionRuleRequest } from '../../models/transmission-rule.model';
import { AdminApiService } from '../../services/admin-api.service';
import { AdminTransmissionRulesService } from '../../services/admin-transmission-rules.service';
import { TransmissionRuleFormComponent } from './transmission-rule-form.component';

/** Channels per category, season and session type that apply to future sessions by themselves. */
@Component({
  selector: 'app-transmission-rules-page',
  standalone: true,
  imports: [FormDialogComponent, PageHeaderComponent, RecordListComponent, TransmissionRuleFormComponent],
  template: `
    <div class="page">
      <app-page-header title="Regras de transmissão"
        text="Defina os canais de uma categoria e temporada uma vez só: eles entram sozinhos nas sessões futuras.">
        <button type="button" class="new" (click)="openNew()"><i class="pi pi-plus" aria-hidden="true"></i>Nova regra</button>
      </app-page-header>

      <p class="notice" role="note">
        <i class="pi pi-info-circle" aria-hidden="true"></i>
        <span>As regras valem automaticamente para as sessões futuras, inclusive as criadas depois. Elas só acrescentam canais:
          nunca tiram nem trocam um vínculo feito à mão. Apagar uma regra também não desfaz os vínculos já criados.</span>
      </p>

      <app-record-list [rows]="rows()" [loading]="loading()" emptyTitle="Nenhuma regra"
        emptyText="Crie uma regra para a Fórmula 1 de 2027, por exemplo, e os canais aparecem nas sessões sem trabalho manual."
        (act)="act($event)" />
    </div>

    <app-form-dialog [header]="editing() ? 'Editar regra' : 'Nova regra'" [(visible)]="formOpen">
      @if (formOpen()) {
        <app-transmission-rule-form [value]="editing()" [categories]="categories()" [transmissions]="channels()"
          [saving]="saving()" (save)="save($event)" (cancel)="formOpen.set(false)" />
      }
    </app-form-dialog>
  `,
  styleUrl: './transmission-rules-page.component.scss',
})
export class TransmissionRulesPageComponent implements OnInit {
  private readonly rulesApi = inject(AdminTransmissionRulesService);
  private readonly admin = inject(AdminApiService);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);

  readonly items = signal<TransmissionRule[]>([]);
  readonly categories = signal<AdminCategory[]>([]);
  readonly channels = signal<AdminTransmission[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly formOpen = signal(false);
  readonly editing = signal<TransmissionRule | null>(null);

  readonly rows = computed(() =>
    [...this.items()]
      .sort((a, b) => a.categoryName.localeCompare(b.categoryName, 'pt-BR') || b.seasonYear - a.seasonYear)
      .map(ruleRow));

  ngOnInit(): void {
    this.load();
    this.admin.categories.list().subscribe({ next: list => this.categories.set(list), error: () => undefined });
    this.admin.transmissions.list().subscribe({ next: list => this.channels.set(list), error: () => undefined });
  }

  load(): void {
    this.loading.set(true);
    this.rulesApi.list()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({ next: list => this.items.set(list), error: (err: HttpErrorResponse) => this.fail(err) });
  }

  openNew(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  act({ action, id }: RowAction): void {
    const rule = this.items().find(r => r.id === id);
    if (!rule) return;
    if (action === 'edit') this.openEdit(rule);
    else if (action === 'remove') this.askRemove(rule);
  }

  save(body: TransmissionRuleRequest): void {
    const current = this.editing();
    this.saving.set(true);
    (current ? this.rulesApi.update(current.id, body) : this.rulesApi.create(body))
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({ next: rule => this.saved(rule), error: (err: HttpErrorResponse) => this.fail(err) });
  }

  private openEdit(rule: TransmissionRule): void {
    this.editing.set(rule);
    this.formOpen.set(true);
  }

  private saved(rule: TransmissionRule): void {
    this.formOpen.set(false);
    this.messages.add({ severity: 'success', summary: 'Regra salva', detail: linkedMessage(rule.linkedSessions), life: 6000 });
    this.load();
  }

  private askRemove(rule: TransmissionRule): void {
    this.confirmation.confirm({
      header: 'Excluir regra?',
      message: `A regra "${ruleTitle(rule)}" deixa de valer para as sessões futuras. Os vínculos que ela já criou continuam.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Excluir',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.remove(rule),
    });
  }

  private remove(rule: TransmissionRule): void {
    this.rulesApi.remove(rule.id).subscribe({
      next: () => {
        this.messages.add({ severity: 'success', summary: 'Regra excluída', detail: ruleTitle(rule), life: 4000 });
        this.load();
      },
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  private fail(err: HttpErrorResponse): void {
    if (err.status === 401) return;
    this.messages.add({ severity: 'error', summary: 'Regras de transmissão', detail: ruleError(err.status), life: 8000 });
  }
}
