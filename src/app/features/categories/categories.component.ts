import { Component, OnInit, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { CategoryContentComponent } from "./category-content/category-content.component";
import { DriverStandingsComponent } from "./driver-standings/driver-standings.component";
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CategoryService, CategoryData } from '../../services/category.service';
import { Subscription } from 'rxjs';
import { NewsCardComponent } from '../components/news-card/news-card.component';
import { NewsService } from '../../services/news.service';
import { News } from '../../models/news.model';
import { CommonModule } from '@angular/common';
import {
  CategoryImagePipe,
  CategoryImageSrcsetPipe,
  fallbackCategoryImage,
  GENERIC_CATEGORY_IMAGE,
} from '../../shared/pipes/category-image.pipe';
import { currentSeasonYear } from './season-years';
import { SourceCreditComponent } from '../../shared/ui/source-credit/source-credit.component';
import { officialSite, Source } from '../../utils/source.utils';
import { Category } from '../../models/category.model';
import { SeoService } from '../../core/services/seo.service';
import { NOT_FOUND_PAGE, categoryDescription, categoryTitle } from '../../core/services/seo-text';


@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [
    CategoryContentComponent,
    DriverStandingsComponent,
    NewsCardComponent,
    CommonModule,
    CategoryImagePipe,
    CategoryImageSrcsetPipe,
    RouterLink,
    SourceCreditComponent
  ],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss'
})
export class CategoriesComponent implements OnInit, OnDestroy {
  selectedCategory: string = 'FORMULA1';
  nameCategorySelected: string = 'Fórmula 1';
  selectedSeasonYear: number = currentSeasonYear();
  private subscription: Subscription = new Subscription();
  newsList: News[] = [];
  readonly genericImage = GENERIC_CATEGORY_IMAGE;
  private readonly seo = inject(SeoService);


  constructor(
    private route: ActivatedRoute,
    readonly categoryService: CategoryService,
    private newsService: NewsService
  ) {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const key = params.get('key');
      if (key) this.categoryService.selectCategory(key);
    });
    effect(() => this.updateSeo(this.selectedCat()));
  }

  private updateSeo(category: Category | undefined): void {
    if (category) {
      const path = `/categories/${category.categoryShort}`;
      this.seo.setPage({ title: categoryTitle(category), description: categoryDescription(category), path, image: category.imageUrl });
    } else if (this.categoryService.status() === 'ready') {
      this.seo.setPage({ ...NOT_FOUND_PAGE, path: this.seo.currentPath(), robots: 'noindex' });
    }
  }

  /** A shared link may name a category that was hidden or removed. */
  get isUnknownCategory(): boolean {
    return this.categoryService.status() === 'ready' && !this.categoryService.labelOf(this.selectedCategory);
  }

  ngOnInit(): void {
    window.scrollTo(0, 0);
    this.categoryService.load();
    
    // Inscrever-se nas mudanças de categoria do serviço
    this.subscription.add(
      this.categoryService.selectedCategory$.subscribe((category: CategoryData) => {
        this.selectedCategory = category.value;
        this.selectedKey.set(category.value);
        this.nameCategorySelected = category.label;
        this.loadNews();
      })
    );
  }

  onSeasonYearChange(year: number): void {
    this.selectedSeasonYear = year;
  }

  get selectedCategoryImageUrl(): string | null | undefined {
    return this.selected?.imageUrl;
  }

  /** Computed, so the binding gets the same object until the category or its URLs change. */
  readonly calendarSource = computed<Source | null>(() => officialSite(this.selectedCat()?.officialUrls));

  private readonly selectedKey = signal('FORMULA1');
  private readonly selectedCat = computed<Category | undefined>(() =>
    this.categoryService.categories().find(c => c.categoryShort === this.selectedKey()));

  private get selected(): Category | undefined {
    return this.selectedCat();
  }

  onPhotoError(event: Event): void {
    fallbackCategoryImage(event, this.selectedCategory, this.selectedCategoryImageUrl);
  }


  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  loadNews(): void {
    this.newsService.getNewsByCategory(this.selectedCategory, 10)
      .subscribe({
        next: (news) => this.newsList = news,
        error: () => this.newsList = []
    });
  }

}
