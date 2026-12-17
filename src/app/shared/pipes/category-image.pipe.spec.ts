import { environment } from '../../../environments/environment';
import { resizedImageUrl, responsiveImage } from '../../utils/remote-image.utils';
import {
  CategoryImagePipe,
  categoryImageSrcset,
  categoryImageUrls,
  randomCategoryImageUrl,
  RandomCategoryImageUrlPipe,
  fallbackCategoryImage,
  GENERIC_CATEGORY_IMAGE,
} from './category-image.pipe';

const ADMIN_PHOTO = 'https://jenjqjjctlnbtekaehvz.supabase.co/storage/v1/object/public/category-images/a349dcfd.jpg';

describe('CategoryImagePipe', () => {
  const pipe = new CategoryImagePipe();
  const apiOrigin = new URL(environment.apiUrl).origin;

  it('shows the admin photo from Supabase through the image optimizer', () => {
    expect(pipe.transform('FORMULA1', ADMIN_PHOTO)).toBe(resizedImageUrl(ADMIN_PHOTO, 960));
  });

  it('returns the photo path of a known category', () => {
    expect(pipe.transform('FORMULA1')).toBe('assets/categories/formula1/ferrari-960.webp');
    expect(pipe.transform('DRIFT')).toBe('assets/categories/drift/drift-960.webp');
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
    expect(pipe.transform('FORMULA1', 'http://cdn.example.com/f1.jpg')).toBe('assets/categories/formula1/ferrari-960.webp');
    expect(pipe.transform('TURISMO_NACIONAL', 'javascript:alert(1)')).toBe('');
  });

  it('falls back from a broken image to the bundled asset, then the generic SVG', () => {
    const imgWithAsset = document.createElement('img');
    fallbackCategoryImage({ target: imgWithAsset } as unknown as Event, 'STOCK_CAR');
    expect(imgWithAsset.getAttribute('src')).toBe('assets/categories/stock-car/stock-car-1-960.webp');
    expect(imgWithAsset.getAttribute('srcset')).toBe(categoryImageSrcset('STOCK_CAR'));

    const imgGeneric = document.createElement('img');
    imgGeneric.setAttribute('srcset', 'https://cdn.example.com/broken.jpg 800w');
    fallbackCategoryImage({ target: imgGeneric } as unknown as Event, 'WEC');
    expect(imgGeneric.getAttribute('src')).toBe(GENERIC_CATEGORY_IMAGE);
    expect(imgGeneric.hasAttribute('srcset')).toBeFalse();
  });

  it('falls back from a resized admin photo to the original file, then the bundled asset', () => {
    const img = document.createElement('img');
    img.setAttribute('srcset', responsiveImage(ADMIN_PHOTO)!.srcset);
    const error = { target: img } as unknown as Event;

    fallbackCategoryImage(error, 'STOCK_CAR', ADMIN_PHOTO);
    expect(img.getAttribute('src')).toBe(ADMIN_PHOTO);
    expect(img.hasAttribute('srcset')).toBeFalse();

    fallbackCategoryImage(error, 'STOCK_CAR', ADMIN_PHOTO);
    expect(img.getAttribute('src')).toBe('assets/categories/stock-car/stock-car-1-960.webp');
  });

  it('goes straight to the bundled asset when the admin photo is not resized', () => {
    const img = document.createElement('img');
    fallbackCategoryImage({ target: img } as unknown as Event, 'STOCK_CAR', 'https://cdn.example.com/f1.jpg');
    expect(img.getAttribute('src')).toBe('assets/categories/stock-car/stock-car-1-960.webp');
  });
});

describe('categoryImageSrcset', () => {
  it('lists every bundled width of a known category', () => {
    expect(categoryImageSrcset('FORMULA1')).toBe(
      'assets/categories/formula1/ferrari-480.webp 480w, assets/categories/formula1/ferrari-960.webp 960w, assets/categories/formula1/ferrari-1600.webp 1600w'
    );
  });

  it('is null when the admin photo is shown or the category has no bundled photo', () => {
    expect(categoryImageSrcset('FORMULA1', 'https://cdn.example.com/f1.jpg')).toBeNull();
    expect(categoryImageSrcset('FIA_FORMULA3')).toBeNull();
  });

  it('lists the optimizer widths of an admin photo from Supabase', () => {
    expect(categoryImageSrcset('FORMULA1', ADMIN_PHOTO)).toBe(responsiveImage(ADMIN_PHOTO)!.srcset);
  });

  it('keeps the bundled sizes when the admin address is unsafe', () => {
    expect(categoryImageSrcset('FORMULA1', 'http://cdn.example.com/f1.jpg')).toContain('ferrari-480.webp 480w');
  });
});

describe('categoryImageUrls', () => {
  it('keeps the admin order and skips blank addresses', () => {
    expect(categoryImageUrls({ imageUrl: 'a', imageUrls: ['a', ' ', 'b'] })).toEqual(['a', 'b']);
  });

  it('falls back to imageUrl when the API sends no list', () => {
    expect(categoryImageUrls({ imageUrl: 'a' })).toEqual(['a']);
    expect(categoryImageUrls({ imageUrl: 'a', imageUrls: [] })).toEqual(['a']);
  });

  it('is empty without any photo', () => {
    expect(categoryImageUrls({ imageUrl: ' ', imageUrls: null })).toEqual([]);
    expect(categoryImageUrls(undefined)).toEqual([]);
  });
});

describe('randomCategoryImageUrl', () => {
  const category = { imageUrl: 'a', imageUrls: ['a', 'b', 'c'] };

  it('draws any of the photos', () => {
    const random = spyOn(Math, 'random');
    random.and.returnValue(0);
    expect(randomCategoryImageUrl(category)).toBe('a');
    random.and.returnValue(0.5);
    expect(randomCategoryImageUrl(category)).toBe('b');
    random.and.returnValue(0.99);
    expect(randomCategoryImageUrl(category)).toBe('c');
  });

  it('is null for a category without photos, so the bundled photo is used', () => {
    expect(randomCategoryImageUrl({ imageUrls: [] })).toBeNull();
    expect(randomCategoryImageUrl(null)).toBeNull();
  });

  it('is offered to templates as a pipe', () => {
    spyOn(Math, 'random').and.returnValue(0.99);
    expect(new RandomCategoryImageUrlPipe().transform(category)).toBe('c');
  });
});
