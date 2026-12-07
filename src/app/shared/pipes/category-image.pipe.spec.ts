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

  it('prefers the https photo the admin uploaded', () => {
    expect(pipe.transform('FORMULA1', 'https://cdn.example.com/f1.jpg')).toBe('https://cdn.example.com/f1.jpg');
    expect(pipe.transform('TURISMO_NACIONAL', 'https://cdn.example.com/tn.jpg')).toBe('https://cdn.example.com/tn.jpg');
  });

  it('ignores an admin photo that is not https', () => {
    expect(pipe.transform('FORMULA1', 'http://cdn.example.com/f1.jpg')).toBe('assets/categories/formula1/ferrari.jpg');
    expect(pipe.transform('TURISMO_NACIONAL', 'javascript:alert(1)')).toBe('');
  });
});
