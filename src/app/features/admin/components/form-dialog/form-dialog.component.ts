import { Component, input, model } from '@angular/core';
import { DialogModule } from 'primeng/dialog';

/** The dialog every admin form opens in: full width on a phone, scrolls when the form is long. */
@Component({
  selector: 'app-form-dialog',
  standalone: true,
  imports: [DialogModule],
  template: `
    <p-dialog [header]="header()" [visible]="visible()" (visibleChange)="visible.set($event)" [modal]="true"
      [draggable]="false" [dismissableMask]="false" [style]="{ width: '40rem' }"
      [breakpoints]="{ '640px': '100vw' }" styleClass="admin-form-dialog">
      <ng-content />
    </p-dialog>
  `,
})
export class FormDialogComponent {
  readonly header = input.required<string>();
  readonly visible = model(false);
}
