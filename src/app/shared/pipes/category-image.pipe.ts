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

@Pipe({
  name: 'categoryImage'
})
export class CategoryImagePipe implements PipeTransform {

  transform(category: string | null | undefined): string {
    const image = IMAGES[category ?? ''];
    return image ? `assets/categories/${image}` : '';
  }

}
