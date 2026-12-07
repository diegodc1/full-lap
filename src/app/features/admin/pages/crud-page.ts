import { Directive, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { AdminRecord, DeleteResult } from '../models/admin.model';
import { apiErrorMessage } from '../models/admin-format';
import { RowAction } from '../components/record-list/record-list.component';
import { AdminResource, ListFilter } from '../services/admin-resource';

/**
 * What every list page shares: load, open the form, save, delete with a confirmation and restore.
 * A page names its resource and how to call one record; the rest is here.
 */
@Directive()
export abstract class CrudPage<T extends AdminRecord, R> implements OnInit {
  protected abstract readonly resource: AdminResource<T, R>;
  protected abstract readonly noun: string;
  protected abstract nameOf(item: T): string;

  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);

  readonly items = signal<T[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showDeleted = signal(false);
  readonly formOpen = signal(false);
  readonly editing = signal<T | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected filter(): ListFilter {
    return {};
  }

  load(): void {
    this.loading.set(true);
    this.resource
      .list({ ...this.filter(), includeDeleted: this.showDeleted() })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({ next: items => this.items.set(items), error: err => this.fail(err) });
  }

  toggleDeleted(show: boolean): void {
    this.showDeleted.set(show);
    this.load();
  }

  openNew(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  openEdit(item: T): void {
    this.editing.set(item);
    this.formOpen.set(true);
  }

  save(body: R): void {
    const current = this.editing();
    this.saving.set(true);
    (current ? this.resource.update(current.id, body) : this.resource.create(body))
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: saved => this.saved(saved, !current),
        error: err => this.fail(err),
      });
  }

  act({ action, id }: RowAction): void {
    const item = this.items().find(i => i.id === id);
    if (!item) return;
    if (action === 'edit') this.openEdit(item);
    else if (action === 'remove') this.askRemove(item);
    else if (action === 'restore') this.restore(item);
    else this.extraAction(action, item);
  }

  protected extraAction(_action: string, _item: T): void {}

  protected notify(severity: 'success' | 'info' | 'error', summary: string, detail = ''): void {
    this.messages.add({ severity, summary, detail, life: severity === 'error' ? 8000 : 4000 });
  }

  protected fail(err: HttpErrorResponse): void {
    if (err.status !== 401) this.notify('error', 'Não deu certo', apiErrorMessage(err));
  }

  protected replace(item: T): void {
    this.items.update(list => list.map(i => (i.id === item.id ? item : i)));
  }

  private saved(item: T, created: boolean): void {
    this.formOpen.set(false);
    this.notify('success', created ? 'Criado' : 'Salvo', this.nameOf(item));
    this.load();
  }

  private askRemove(item: T): void {
    this.confirmation.confirm({
      header: `Excluir ${this.noun}?`,
      message: `"${this.nameOf(item)}" sai do site e do app. Se tiver registros ligados, fica na lixeira e pode ser restaurado.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Excluir',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.remove(item),
    });
  }

  private remove(item: T): void {
    this.resource.remove(item.id).subscribe({
      next: res => this.removed(item, res),
      error: err => this.fail(err),
    });
  }

  private removed(item: T, res: DeleteResult): void {
    const soft = res.action === 'SOFT_DELETED';
    this.notify('success', soft ? 'Movido para a lixeira' : 'Excluído', soft ? res.reason ?? this.nameOf(item) : this.nameOf(item));
    this.load();
  }

  private restore(item: T): void {
    this.resource.restore(item.id).subscribe({
      next: restored => {
        this.notify('success', 'Restaurado', this.nameOf(restored));
        this.load();
      },
      error: err => this.fail(err),
    });
  }
}
