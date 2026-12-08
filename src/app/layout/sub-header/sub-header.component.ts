import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  ViewChildren,
  QueryList,
  HostListener,
  NgZone,
  effect,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { CategoryService, CategoryData } from '../../services/category.service';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

export interface CategoryOption {
  label: string;
  value: string;
}

export interface CategorySplitResult<T = CategoryOption> {
  visible: T[];
  overflow: T[];
}

/** Picks the longest prefix of [items] that fits cleanly inside [containerWidth], reserving [overflowButtonWidth] when overflow is needed. */
export function splitVisibleCategories<T>(
  items: readonly T[],
  itemWidths: readonly number[],
  containerWidth: number,
  overflowButtonWidth: number,
  gap: number = 0
): CategorySplitResult<T> {
  if (items.length === 0) {
    return { visible: [], overflow: [] };
  }
  if (containerWidth <= 0) {
    return { visible: [], overflow: [...items] };
  }

  const safeGap = Math.max(0, gap);
  const widths = items.map((_, i) => Math.max(0, itemWidths[i] ?? 0));
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + safeGap * Math.max(0, items.length - 1);

  if (totalWidth <= containerWidth) {
    return { visible: [...items], overflow: [] };
  }

  const budget = Math.max(0, containerWidth - Math.max(0, overflowButtonWidth) - safeGap);
  const visible: T[] = [];
  const overflow: T[] = [];
  let used = 0;

  for (let i = 0; i < items.length; i++) {
    const nextWidth = widths[i] + (visible.length > 0 ? safeGap : 0);
    if (overflow.length === 0 && used + nextWidth <= budget) {
      visible.push(items[i]);
      used += nextWidth;
    } else {
      overflow.push(items[i]);
    }
  }

  return { visible, overflow };
}

function sameCategoryList(a: readonly CategoryOption[], b: readonly CategoryOption[]): boolean {
  return a.length === b.length
    && a.every((item, i) => item.value === b[i].value && item.label === b[i].label);
}

@Component({
  selector: 'app-sub-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sub-header.component.html',
  styleUrl: './sub-header.component.scss'
})
export class SubHeaderComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('categoriesContainer', { static: false }) categoriesContainer?: ElementRef<HTMLElement>;
  @ViewChildren('measureChip') measureChips?: QueryList<ElementRef<HTMLElement>>;
  @ViewChild('measureOverflow', { static: false }) measureOverflow?: ElementRef<HTMLElement>;

  readonly categoryService = inject(CategoryService);
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);

  selectedCategory: string = 'FORMULA1';
  categoryOptions: CategoryOption[] = [];
  visibleCategories: CategoryOption[] = [];
  overflowCategories: CategoryOption[] = [];
  currentCategoryLabel: string = 'Fórmula 1';
  showDropdown: boolean = false;
  isOnCategoriesPage: boolean = false;
  private subscription: Subscription = new Subscription();
  private resizeObserver?: ResizeObserver;
  private destroyed = false;

  constructor() {
    effect(() => {
      this.categoryOptions = this.categoryService.categories()
        .map(c => ({ label: c.name, value: c.categoryShort }));
      setTimeout(() => {
        if (!this.destroyed) {
          this.calculateVisibleCategories();
        }
      });
    });
  }

  ngOnInit() {
    this.categoryService.load();

    this.subscription.add(
      this.categoryService.selectedCategory$.subscribe((category: CategoryData) => {
        this.selectedCategory = category.value;
        this.currentCategoryLabel = category.label;
      })
    );

    // Verificar rota atual e monitorar mudanças de rota
    this.checkCurrentRoute();
    this.subscription.add(
      this.router.events.pipe(
        filter(event => event instanceof NavigationEnd)
      ).subscribe(() => {
        this.checkCurrentRoute();
      })
    );
  }

  ngAfterViewInit() {
    const container = this.categoriesContainer?.nativeElement;
    if (container && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.ngZone.run(() => this.calculateVisibleCategories());
      });
      this.resizeObserver.observe(container);
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!this.destroyed) {
          this.ngZone.run(() => this.calculateVisibleCategories());
        }
      });
    }
  }

  @HostListener('window:resize')
  onResize() {
    this.calculateVisibleCategories();
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    this.subscription.unsubscribe();
  }

  onCategoryClick(categoryValue: string | null) {
    // Encontra o label da categoria selecionada
    let categoryLabel = 'Todas as categorias';
    if (categoryValue) {
      const category = this.categoryOptions.find(cat => cat.value === categoryValue);
      categoryLabel = category ? category.label : categoryValue;
    }
    
    // Seleciona a categoria no serviço
    if (categoryValue) {
      this.categoryService.selectCategory(categoryValue, categoryLabel);
    }
    
    this.router.navigate(categoryValue ? ['/categories', categoryValue] : ['/categories']);
  }

  getCurrentCategoryLabel(): string {
    return this.currentCategoryLabel;
  }

  calculateVisibleCategories() {
    if (!this.categoriesContainer) return;

    const container = this.categoriesContainer.nativeElement;
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 767;

    // Em mobile, mostrar todas as categorias com scroll horizontal
    if (isMobile) {
      this.applyCategorySplit(this.categoryOptions, []);
      return;
    }

    const containerWidth = Math.floor(container.getBoundingClientRect().width);
    const gap = typeof getComputedStyle === 'function'
      ? (parseFloat(getComputedStyle(container).columnGap) || 0)
      : 0;
    const itemWidths = (this.measureChips?.toArray() ?? [])
      .map(ref => Math.ceil(ref.nativeElement.getBoundingClientRect().width));
    const overflowWidth = this.measureOverflow
      ? Math.ceil(this.measureOverflow.nativeElement.getBoundingClientRect().width)
      : 0;

    const { visible, overflow } = splitVisibleCategories(
      this.categoryOptions,
      itemWidths,
      containerWidth,
      overflowWidth,
      gap
    );
    this.applyCategorySplit(visible, overflow);
  }

  private applyCategorySplit(visible: CategoryOption[], overflow: CategoryOption[]) {
    if (sameCategoryList(this.visibleCategories, visible)
      && sameCategoryList(this.overflowCategories, overflow)) {
      return;
    }
    this.visibleCategories = visible;
    this.overflowCategories = overflow;
    if (overflow.length === 0) {
      this.showDropdown = false;
    }
  }

  toggleDropdown() {
    this.showDropdown = !this.showDropdown;
  }

  closeDropdown() {
    this.showDropdown = false;
  }

  checkCurrentRoute() {
    this.isOnCategoriesPage = this.router.url.startsWith('/categories/');
  }

  reveal(chip: HTMLElement): void {
    chip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  isCategoryActive(categoryValue: string | null): boolean {
    if (!this.isOnCategoriesPage) {
      return false;
    }
    
    if (categoryValue === null) {
      return !this.selectedCategory;
    }
    
    return this.selectedCategory === categoryValue;
  }
}