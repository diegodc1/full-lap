import { Component, input } from '@angular/core';
import { DiffRow } from '../../models/snapshot-diff';

@Component({
  selector: 'app-snapshot-diff',
  standalone: true,
  templateUrl: './snapshot-diff.component.html',
  styleUrl: './snapshot-diff.component.scss',
})
export class SnapshotDiffComponent {
  readonly rows = input.required<DiffRow[]>();
}
