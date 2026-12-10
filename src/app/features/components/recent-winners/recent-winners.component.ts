import { Component, input } from '@angular/core';
import { RecentWinner } from '../../../models/circuit.model';

@Component({
  selector: 'app-recent-winners',
  standalone: true,
  template: `
    <table class="winners">
      <caption>Últimos vencedores</caption>
      <thead>
        <tr><th scope="col">Ano</th><th scope="col">Piloto</th></tr>
      </thead>
      <tbody>
        @for (w of winners(); track $index) {
          <tr><td class="year">{{ w.year }}</td><td class="driver">{{ w.driver }}</td></tr>
        }
      </tbody>
    </table>
  `,
  styleUrl: './recent-winners.component.scss',
})
export class RecentWinnersComponent {
  readonly winners = input.required<RecentWinner[]>();
}
