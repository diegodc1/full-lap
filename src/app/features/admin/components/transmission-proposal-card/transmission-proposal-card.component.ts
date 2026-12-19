import { Component, computed, input, output } from '@angular/core';
import { Decision } from '../../models/import.model';
import { brasiliaTime } from '../../models/automation.model';
import {
  channelView, CONFIDENCE_LABELS, CONFIDENCE_TONES, linkHost, ORIGIN_ICONS, ORIGIN_LABELS, safeLink, sessionKind, TransmissionProposal,
} from '../../models/transmission-proposal.model';

/** One suggested channel for one session: where it came from, how sure it is, the link and the source to check. */
@Component({
  selector: 'app-transmission-proposal-card',
  standalone: true,
  templateUrl: './transmission-proposal-card.component.html',
  styleUrls: ['../proposal-card/proposal-card.component.scss', './transmission-proposal-card.component.scss'],
})
export class TransmissionProposalCardComponent {
  readonly proposal = input.required<TransmissionProposal>();
  readonly decision = input<Decision | null>(null);
  readonly disabled = input(false);
  readonly decide = output<Decision | null>();

  readonly channel = computed(() => channelView(this.proposal()));
  readonly origin = computed(() => ORIGIN_LABELS[this.proposal().origin]);
  readonly originIcon = computed(() => ORIGIN_ICONS[this.proposal().origin]);
  readonly confidence = computed(() => CONFIDENCE_LABELS[this.proposal().confidence]);
  readonly kind = computed(() => sessionKind(this.proposal()));
  readonly when = computed(() => brasiliaTime(this.proposal().session.datetime));
  readonly link = computed(() => safeLink(this.proposal().url));
  readonly source = computed(() => safeLink(this.proposal().sourceUrl));
  readonly sourceHost = computed(() => linkHost(this.proposal().sourceUrl));
  readonly cardClass = computed(() => {
    const d = this.decision();
    return `card ${CONFIDENCE_TONES[this.proposal().confidence]}${d === 'APPROVE' ? ' approve' : d === 'REJECT' ? ' reject' : ''}`;
  });
}
