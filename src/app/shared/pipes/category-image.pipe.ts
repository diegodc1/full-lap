import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../../environments/environment';

const IMAGES: Record<string, string> = {
  FORMULA1: 'formula1/ferrari.jpg',
  FORMULA_E: 'formula-e/formula-e.jpg',
  STOCK_CAR: 'stock-car/stock-car-1.jpg',
  FORMULA_INDY: 'formula-indy/formula-indy-1.jpg',
  NASCAR_BRASIL: 'nascar/nascar.jpg',
  PORSCHE_CUP: 'porsche-cup/porsche-cup.jpg',
  COPA_TRUCK: 'copa-truck/copa-truck.jpg',
  DRIFT: 'drift/drift.jpg',
};

export const GENERIC_CATEGORY_IMAGE = 'assets/categories/generic.svg';

const apiOrigin = new URL(environment.apiUrl).origin;
const isHttps = (url: string | null | undefined): url is string => /^https:\/\//i.test(url ?? '');

/** Resolves an admin image URL (absolute https or relative /api/... on the API host), else null. */
export function resolveCategoryImageUrl(imageUrl: string | null | undefined): string | null {
  const trimmed = imageUrl?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/api/')) return `${apiOrigin}${trimmed}`;
  return isHttps(trimmed) ? trimmed : null;
}

/** The admin's photo when valid (https or /api/...), else the bundled photo of the key, else ''. */
export function categoryImage(key: string | null | undefined, imageUrl?: string | null): string {
  const resolved = resolveCategoryImageUrl(imageUrl);
  if (resolved) return resolved;
  const image = IMAGES[key ?? ''];
  return image ? `assets/categories/${image}` : '';
}

/** Handles runtime broken image URLs by falling back to the bundled photo, then the generic SVG. */
export function fallbackCategoryImage(event: Event, key?: string | null): void {
  const img = event.target as HTMLImageElement | null;
  if (!img || img.dataset['fallbackApplied'] === '1') return;
  img.dataset['fallbackApplied'] = '1';
  img.src = categoryImage(key) || GENERIC_CATEGORY_IMAGE;
}

@Pipe({
  name: 'categoryImage'
})
export class CategoryImagePipe implements PipeTransform {

  transform(category: string | null | undefined, imageUrl?: string | null): string {
    return categoryImage(category, imageUrl);
  }

}
