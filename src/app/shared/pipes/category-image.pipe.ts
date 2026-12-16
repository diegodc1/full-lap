import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Each photo is bundled as <name>-<width>.webp in every width of IMAGE_WIDTHS. */
const IMAGES: Record<string, string> = {
  FORMULA1: 'formula1/ferrari',
  FORMULA_E: 'formula-e/formula-e',
  STOCK_CAR: 'stock-car/stock-car-1',
  FORMULA_INDY: 'formula-indy/formula-indy-1',
  NASCAR_BRASIL: 'nascar/nascar',
  PORSCHE_CUP: 'porsche-cup/porsche-cup',
  COPA_TRUCK: 'copa-truck/copa-truck',
  DRIFT: 'drift/drift',
};
const IMAGE_WIDTHS = [480, 960, 1600];
const DEFAULT_WIDTH = 960;

const bundledImage = (image: string, width: number) => `assets/categories/${image}-${width}.webp`;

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
  return image ? bundledImage(image, DEFAULT_WIDTH) : '';
}

/** The srcset of the bundled photo, or null when the admin's photo (single size) or no photo is shown. */
export function categoryImageSrcset(key: string | null | undefined, imageUrl?: string | null): string | null {
  const image = IMAGES[key ?? ''];
  if (!image || resolveCategoryImageUrl(imageUrl)) return null;
  return IMAGE_WIDTHS.map(width => `${bundledImage(image, width)} ${width}w`).join(', ');
}

/** Handles runtime broken image URLs by falling back to the bundled photo, then the generic SVG. */
export function fallbackCategoryImage(event: Event, key?: string | null): void {
  const img = event.target as HTMLImageElement | null;
  if (!img || img.dataset['fallbackApplied'] === '1') return;
  img.dataset['fallbackApplied'] = '1';
  const srcset = categoryImageSrcset(key);
  if (srcset) img.srcset = srcset;
  else img.removeAttribute('srcset');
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

@Pipe({
  name: 'categoryImageSrcset'
})
export class CategoryImageSrcsetPipe implements PipeTransform {

  transform(category: string | null | undefined, imageUrl?: string | null): string | null {
    return categoryImageSrcset(category, imageUrl);
  }

}
