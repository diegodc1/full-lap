import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../../environments/environment';
import { responsiveImage } from '../../utils/remote-image.utils';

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

export interface CategoryPhotos {
  imageUrl?: string | null;
  imageUrls?: readonly string[] | null;
}

/** The category's photos in the admin's order; responses without imageUrls fall back to imageUrl. */
export function categoryImageUrls(category: CategoryPhotos | null | undefined): string[] {
  const urls = category?.imageUrls?.filter(url => !!url?.trim()) ?? [];
  if (urls.length) return urls;
  return category?.imageUrl?.trim() ? [category.imageUrl] : [];
}

/** One of the category's photos, drawn at random; null when it has none. */
export function randomCategoryImageUrl(category: CategoryPhotos | null | undefined): string | null {
  const urls = categoryImageUrls(category);
  return urls.length ? urls[Math.floor(Math.random() * urls.length)] : null;
}

/** The admin's photo when valid (https or /api/...), resized when we can, else the bundled photo of the key, else ''. */
export function categoryImage(key: string | null | undefined, imageUrl?: string | null): string {
  const resolved = resolveCategoryImageUrl(imageUrl);
  if (resolved) return responsiveImage(resolved)?.src ?? resolved;
  const image = IMAGES[key ?? ''];
  return image ? bundledImage(image, DEFAULT_WIDTH) : '';
}

/** The srcset of the admin's photo when it can be resized, or of the bundled photo; null for a single size or no photo. */
export function categoryImageSrcset(key: string | null | undefined, imageUrl?: string | null): string | null {
  const resolved = resolveCategoryImageUrl(imageUrl);
  if (resolved) return responsiveImage(resolved)?.srcset ?? null;
  const image = IMAGES[key ?? ''];
  if (!image) return null;
  return IMAGE_WIDTHS.map(width => `${bundledImage(image, width)} ${width}w`).join(', ');
}

/**
 * Handles a broken image: a resized admin photo falls back to the original file (local server, optimizer
 * quota), then to the bundled photo, then the generic SVG.
 */
export function fallbackCategoryImage(event: Event, key?: string | null, imageUrl?: string | null): void {
  const img = event.target as HTMLImageElement | null;
  if (!img || img.dataset['fallbackApplied'] === '1') return;
  const original = resolveCategoryImageUrl(imageUrl);
  if (original && responsiveImage(original) && img.dataset['originalApplied'] !== '1') {
    img.dataset['originalApplied'] = '1';
    img.removeAttribute('srcset');
    img.src = original;
    return;
  }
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

/** Pure, so each binding draws once and keeps its photo until it gets another category object. */
@Pipe({
  name: 'randomCategoryImageUrl'
})
export class RandomCategoryImageUrlPipe implements PipeTransform {

  transform(category: CategoryPhotos | null | undefined): string | null {
    return randomCategoryImageUrl(category);
  }

}
