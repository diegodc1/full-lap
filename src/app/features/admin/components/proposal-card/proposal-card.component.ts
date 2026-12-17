import { Component, computed, ElementRef, HostListener, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { eventName } from '../../models/decisions';
import { Decision, Proposal } from '../../models/import.model';
import { dateRange, diffRows } from '../../models/snapshot-diff';
import { withZone, zoneOf } from '../../models/source-zone';
import { hasManySources, proposalDivergences, SourceChoice, sourcesOf } from '../../models/sources';
import { ActionTagComponent } from '../action-tag/action-tag.component';
import { ChangeListComponent } from '../change-list/change-list.component';
import { SourceBadgeComponent } from '../source-badge/source-badge.component';
import { SourceCompareComponent } from '../source-compare/source-compare.component';
import { SourceZoneComponent } from '../source-zone/source-zone.component';

const KEYS: Record<string, Decision> = { a: 'APPROVE', r: 'REJECT' };
const CARD = 'app-proposal-card > article';

/** One proposal: what it does to the calendar, where it comes from, and the pick to approve or reject it. */
@Component({
  selector: 'app-proposal-card',
  standalone: true,
  imports: [FormsModule, InputTextModule, ActionTagComponent, ChangeListComponent, SourceBadgeComponent, SourceCompareComponent, SourceZoneComponent],
  templateUrl: './proposal-card.component.html',
  styleUrl: './proposal-card.component.scss',
})
export class ProposalCardComponent implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly proposal = input.required<Proposal>();
  readonly decision = input<Decision | null>(null);
  readonly disabled = input(false);
  readonly choice = input<SourceChoice | null>(null);
  readonly zone = input<string | null>(null);
  readonly choiceChange = output<SourceChoice>();
  readonly zoneChange = output<string>();
  readonly decide = output<Decision | null>();
  readonly rename = output<string | undefined>();

  readonly title = computed(() => eventName(this.proposal()));
  readonly event = computed(() => {
    const p = this.proposal();
    return p.after ?? p.before ?? sourcesOf(p)[0]?.snapshot ?? null;
  });
  readonly dates = computed(() => dateRange(this.event()));
  readonly rows = computed(() => diffRows(this.proposal().before, withZone(this.proposal().after, this.zone())));
  readonly sourceZone = computed(() => zoneOf(this.proposal()));
  readonly zoneSessions = computed(() => this.proposal().after?.sessions ?? this.sources()[0]?.snapshot?.sessions ?? []);
  readonly sources = computed(() => sourcesOf(this.proposal()));
  readonly divergences = computed(() => proposalDivergences(this.proposal()));
  readonly compare = computed(() => hasManySources(this.proposal()) && !!this.choice());
  readonly isNew = computed(() => this.proposal().action === 'NEW');
  readonly cardClass = computed(() => `card ${((this.proposal().action as string | undefined) ?? '').toLowerCase()}`);
  readonly name = signal('');

  ngOnInit(): void {
    this.name.set(this.title());
  }

  pick(decision: Decision): void {
    this.decide.emit(this.decision() === decision ? null : decision);
  }

  /** A click keeps the focus on the card, since the button it was on goes away. */
  choose(decision: Decision): void {
    this.pick(decision);
    this.card()?.focus();
  }

  undo(): void {
    this.decide.emit(null);
    this.card()?.focus();
  }

  onName(value: string): void {
    this.name.set(value);
    const name = value.trim();
    this.rename.emit(name && name !== this.title() ? name : undefined);
  }

  /** On a focused card: A approves, R rejects, the arrows move to the next or previous card. */
  @HostListener('keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (e.target !== this.card() || e.ctrlKey || e.metaKey || e.altKey || this.disabled()) return;
    const decision = KEYS[e.key.toLowerCase()];
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!decision && !step) return;
    e.preventDefault();
    if (decision) this.pick(decision);
    this.focusCard(step ?? 1);
  }

  private card(): HTMLElement | null {
    return this.host.nativeElement.querySelector('article');
  }

  private focusCard(step: number): void {
    const cards = [...document.querySelectorAll<HTMLElement>(CARD)];
    cards[cards.indexOf(this.card()!) + step]?.focus();
  }
}
