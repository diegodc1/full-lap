import { environment } from '../../../environments/environment';
import {
  CategoryImagePipe,
  fallbackCategoryImage,
  GENERIC_CATEGORY_IMAGE,
} from './category-image.pipe';

describe('CategoryImagePipe', () => {
  const pipe = new CategoryImagePipe();
  const apiOrigin = new URL(environment.apiUrl).origin;

  it('returns the photo path of a known category', () => {
    expect(pipe.transform('FORMULA1')).toBe('assets/categories/formula1/ferrari.jpg');
    expect(pipe.transform('DRIFT')).toBe('assets/categories/drift/drift.jpg');
  });

  it('returns nothing for a category without a photo', () => {
    expect(pipe.transform('FIA_FORMULA3')).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('prefers the https or relative /api photo the admin uploaded', () => {
    expect(pipe.transform('FORMULA1', 'https://cdn.example.com/f1.jpg')).toBe('https://cdn.example.com/f1.jpg');
    expect(pipe.transform('TURISMO_NACIONAL', '/api/uploads/tn.jpg')).toBe(`${apiOrigin}/api/uploads/tn.jpg`);
    expect(pipe.transform('WRC', '/api/uploads/wrc.jpg')).toBe(`${apiOrigin}/api/uploads/wrc.jpg`);
  });

  it('ignores unsafe or non-https external addresses', () => {
    expect(pipe.transform('FORMULA1', 'http://cdn.example.com/f1.jpg')).toBe('assets/categories/formula1/ferrari.jpg');
    expect(pipe.transform('TURISMO_NACIONAL', 'javascript:alert(1)')).toBe('');
  });

  it('falls back from a broken image to the bundled asset, then the generic SVG', () => {
    const imgWithAsset = document.createElement('img');
    fallbackCategoryImage({ target: imgWithAsset } as unknown as Event, 'STOCK_CAR');
    expect(imgWithAsset.getAttribute('src')).toBe('assets/categories/stock-car/stock-car-1.jpg');

    const imgGeneric = document.createElement('img');
    fallbackCategoryImage({ target: imgGeneric } as unknown as Event, 'WEC');
    expect(imgGeneric.getAttribute('src')).toBe(GENERIC_CATEGORY_IMAGE);
  });
});
