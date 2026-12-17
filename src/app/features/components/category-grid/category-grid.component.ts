import { afterNextRender, Component, computed, DestroyRef, effect, ElementRef, inject, Injector, input, OnInit, signal } from '@angular/core';
import { CategoryService } from '../../../services/category.service';
import { CardCategoryComponent } from '../../home/components/card-category/card-category.component';
import { RandomCategoryImageUrlPipe } from '../../../shared/pipes/category-image.pipe';

/** Counts the columns of a CSS grid from its computed `grid-template-columns` (one track per space-separated size). */
export function countGridColumns(template: string): number {
  const tracks = template.trim().split(/\s+/).filter(track => track && track !== 'none');
  return tracks.length;
}

/**
 * Every public category as a photo card, in the admin's order, with loading and error states.
 * With `maxRows`, only the cards that fill that many full rows are shown; the count follows the width.
 */
@Component({
  selector: 'app-category-grid',
  standalone: true,
  imports: [CardCategoryComponent, RandomCategoryImageUrlPipe],
  templateUrl: './category-grid.component.html',
  styleUrl: './category-grid.component.scss'
})
export class CategoryGridComponent implements OnInit {
  readonly categoryService = inject(CategoryService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Maximum number of rows to show; leave unset to show them all. */
  readonly maxRows = input<number | null>(null);

  /** Columns the grid has at the current width; 0 until measured. */
  readonly columns = signal(0);

  readonly visible = computed(() => {
    const all = this.categoryService.categories();
    const rows = this.maxRows();
    const cols = this.columns();
    if (!rows) return all;
    // Until the column count is measured, show no card: the first painted frame is already the final one.
    return cols ? all.slice(0, rows * cols) : [];
  });

  private readonly injector = inject(Injector);
  private stop = () => {};

  constructor() {
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(this.host.nativeElement);
      this.stop = () => observer.disconnect();
      this.measure();
    });
    // The grid only exists once the categories have loaded: measure again right after it is rendered.
    effect(() => {
      this.categoryService.categories();
      afterNextRender(() => this.measure(), { injector: this.injector });
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  ngOnInit(): void {
    this.categoryService.load();
  }

  /** Re-reads the column count; the grid is `auto-fill`, so it does not depend on how many cards there are. */
  measure(): void {
    const grid = this.host.nativeElement.querySelector('.grid');
    if (!grid) return;
    const cols = countGridColumns(getComputedStyle(grid).gridTemplateColumns);
    if (cols > 0 && cols !== this.columns()) this.columns.set(cols);
  }
}
