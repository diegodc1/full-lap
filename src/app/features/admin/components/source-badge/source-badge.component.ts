import { Component, computed, input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { Confidence, ProposalSource } from '../../models/import.model';
import { CONFIDENCE_LABELS } from '../../models/sources';
import { webUrl } from '../../../../utils/source.utils';

const SEVERITY: Record<Confidence, 'success' | 'warn' | 'danger'> = {
  HIGH: 'success',
  MEDIUM: 'warn',
  LOW: 'danger',
};

/** A source's name, linked to its page, and how much it is trusted. */
@Component({
  selector: 'app-source-badge',
  standalone: true,
  imports: [TagModule],
  template: `
    <span class="badge-source">
      @if (link(); as url) {
        <a [href]="url" target="_blank" rel="noopener noreferrer">{{ source().label }} <i class="pi pi-external-link" aria-hidden="true"></i></a>
      } @else {
        <span>{{ source().label }}</span>
      }
      <p-tag [value]="'Confiança ' + confidence()" [severity]="severity()" />
    </span>
  `,
  styles: `
    .badge-source { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; font-size: 0.85rem; }
    a { color: inherit; text-decoration: underline; overflow-wrap: anywhere; }
    .pi { font-size: 0.7rem; }
  `,
})
export class SourceBadgeComponent {
  readonly source = input.required<ProposalSource>();
  readonly link = computed(() => webUrl(this.source()?.url)?.href ?? null);
  readonly confidence = computed(() => {
    const key = normalizedConfidence(this.source()?.confidence);
    return (key ? CONFIDENCE_LABELS[key] : 'Desconhecida').toLowerCase();
  });
  readonly severity = computed(() => {
    const key = normalizedConfidence(this.source()?.confidence);
    return key ? SEVERITY[key] : 'secondary';
  });
}

function normalizedConfidence(value: unknown): Confidence | null {
  if (typeof value !== 'string') return null;
  const upper = value.trim().toUpperCase();
  return upper === 'HIGH' || upper === 'MEDIUM' || upper === 'LOW' ? upper : null;
}
