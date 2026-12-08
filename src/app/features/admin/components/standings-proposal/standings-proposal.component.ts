import { Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { isWebUrl } from '../../models/sources';
import { StandingProposal } from '../../models/standings.model';
import { CHANGE_LABELS, KIND_LABELS, diffLines, hasTeams, unchangedCount } from '../../models/standings-review';

/** One standings table read from the source: what changes against the saved one, and the buttons to decide. */
@Component({
  selector: 'app-standings-proposal',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './standings-proposal.component.html',
  styleUrl: './standings-proposal.component.scss',
})
export class StandingsProposalComponent {
  readonly proposal = input.required<StandingProposal>();
  readonly busy = input(false);
  readonly approve = output<void>();
  readonly reject = output<void>();

  readonly kinds = KIND_LABELS;
  readonly changeLabels = CHANGE_LABELS;
  readonly lines = computed(() => diffLines(this.proposal().changes));
  readonly unchanged = computed(() => unchangedCount(this.proposal()));
  readonly withTeams = computed(() => hasTeams(this.proposal()));
  readonly sourceLink = computed(() => (isWebUrl(this.proposal().sourceUrl) ? this.proposal().sourceUrl : null));
}
