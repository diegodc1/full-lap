import { CategoryImagePipe } from './category-image.pipe';

describe('CategoryImagePipe', () => {
  const pipe = new CategoryImagePipe();

  it('returns the photo path of a known category', () => {
    expect(pipe.transform('FORMULA1')).toBe('assets/categories/formula1/ferrari.jpg');
    expect(pipe.transform('DRIFT')).toBe('assets/categories/drift/drift.jpg');
  });

  it('returns nothing for a category without a photo', () => {
    expect(pipe.transform('FIA_FORMULA3')).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});
