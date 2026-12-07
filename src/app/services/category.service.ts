import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { Category, CategoryListStatus } from '../models/category.model';
import { environment } from '../../environments/environment';

export interface CategoryData {
  value: string;
  label: string;
}

/** The public categories (visible ones, in the admin's order) and the one the visitor picked. */
@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/categories`;
  private requested = false;

  private readonly selectedCategorySubject = new BehaviorSubject<CategoryData>({
    value: 'FORMULA1',
    label: 'Fórmula 1'
  });

  readonly selectedCategory$ = this.selectedCategorySubject.asObservable();
  readonly categories = signal<Category[]>([]);
  readonly status = signal<CategoryListStatus>('loading');

  getAllCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(this.apiUrl);
  }

  /** Fetches the list once; calling it again only retries after an error. */
  load(): void {
    if (this.requested && this.status() !== 'error') return;
    this.requested = true;
    this.status.set('loading');
    this.getAllCategories().subscribe({
      next: list => {
        this.categories.set(list);
        this.status.set('ready');
        this.refreshSelectedLabel();
      },
      error: () => this.status.set('error')
    });
  }

  labelOf(key: string): string | undefined {
    return this.categories().find(c => c.categoryShort === key)?.name;
  }

  selectCategory(value: string, label = this.labelOf(value) ?? value) {
    this.selectedCategorySubject.next({ value, label });
  }

  getCurrentCategory(): CategoryData {
    return this.selectedCategorySubject.value;
  }

  private refreshSelectedLabel(): void {
    const { value, label } = this.getCurrentCategory();
    const name = this.labelOf(value);
    if (name && name !== label) this.selectCategory(value, name);
  }
}
