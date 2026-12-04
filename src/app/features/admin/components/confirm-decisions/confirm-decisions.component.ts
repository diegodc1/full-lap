import { Component, computed, input, model, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { Summary } from '../../models/decisions';

interface Group {
  title: string;
  items: string[];
}

/** Lists what the confirmation will write to the database before it does. */
@Component({
  selector: 'app-confirm-decisions',
  standalone: true,
  imports: [ButtonModule, DialogModule],
  templateUrl: './confirm-decisions.component.html',
  styleUrl: './confirm-decisions.component.scss',
})
export class ConfirmDecisionsComponent {
  readonly visible = model(false);
  readonly summary = input.required<Summary>();
  readonly saving = input(false);
  readonly confirm = output<void>();

  readonly groups = computed<Group[]>(() => {
    const s = this.summary();
    return [
      { title: 'Eventos novos que serão criados', items: s.added },
      { title: 'Eventos que serão atualizados', items: s.changed },
      { title: 'Eventos que serão apagados', items: s.removed },
      { title: 'Propostas rejeitadas (o calendário não muda)', items: s.rejected },
    ].filter(g => g.items.length > 0);
  });
}
