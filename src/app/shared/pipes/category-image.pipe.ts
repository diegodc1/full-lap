import { Pipe, PipeTransform } from '@angular/core';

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

const isHttps = (url: string | null | undefined): url is string => /^https:\/\//i.test(url ?? '');

/** The admin's photo when it is an https address, else the bundled photo of the key, else ''. */
export function categoryImage(key: string | null | undefined, imageUrl?: string | null): string {
  if (isHttps(imageUrl)) return imageUrl;
  const image = IMAGES[key ?? ''];
  return image ? `assets/categories/${image}` : '';
}

@Pipe({
  name: 'categoryImage'
})
export class CategoryImagePipe implements PipeTransform {

  transform(category: string | null | undefined, imageUrl?: string | null): string {
    return categoryImage(category, imageUrl);
  }

}
