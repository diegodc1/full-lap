import { Component, ElementRef, inject, input, model } from '@angular/core';
import { CategoryTab } from '../../../utils/circuit.utils';

export const categoryTabId = (panelId: string, index: number): string => `${panelId}-tab-${index}`;

/** Tabs that pick a category; arrow keys move between them, as the ARIA tabs pattern expects. */
@Component({
  selector: 'app-category-tabs',
  standalone: true,
  templateUrl: './category-tabs.component.html',
  styleUrl: './category-tabs.component.scss',
})
export class CategoryTabsComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly tabs = input.required<CategoryTab[]>();
  readonly selected = model.required<string>();
  readonly label = input.required<string>();
  readonly panelId = input.required<string>();

  tabId(key: string): string {
    return categoryTabId(this.panelId(), this.tabs().findIndex(t => t.key === key));
  }

  select(key: string): void {
    this.selected.set(key);
  }

  move(event: KeyboardEvent, index: number): void {
    const last = this.tabs().length - 1;
    const steps: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last };
    const next = steps[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = next < 0 ? last : next > last ? 0 : next;
    this.select(this.tabs()[target].key);
    this.host.nativeElement.querySelectorAll<HTMLButtonElement>('[role="tab"]')[target]?.focus();
  }
}
