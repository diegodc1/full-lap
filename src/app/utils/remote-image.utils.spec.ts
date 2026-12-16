import { IMAGE_WIDTHS, resizedImageUrl, responsiveImage } from './remote-image.utils';

const PHOTO = 'https://jenjqjjctlnbtekaehvz.supabase.co/storage/v1/object/public/category-images/circuits/photos/abc.jpg';
const BUCKET = 'https://jenjqjjctlnbtekaehvz.supabase.co/storage/v1/object/public/category-images/';

describe('remote-image.utils', () => {
  it('builds a Vercel optimizer URL with the source encoded', () => {
    expect(resizedImageUrl(PHOTO, 640)).toBe(`/_vercel/image?url=${encodeURIComponent(PHOTO)}&w=640&q=70`);
  });

  it('offers every allowed width of a circuit photo', () => {
    const image = responsiveImage(PHOTO)!;

    expect(image.src).toBe(resizedImageUrl(PHOTO, 960));
    expect(image.srcset.split(', ').length).toBe(IMAGE_WIDTHS.length);
    expect(image.srcset).toContain(`${resizedImageUrl(PHOTO, 320)} 320w`);
    expect(image.srcset).toContain(`${resizedImageUrl(PHOTO, 1920)} 1920w`);
  });

  it('resizes the category photos the admin uploads to the top of the bucket', () => {
    for (const file of ['a349dcfd-fed3-43fa-8bfa-dab999a1bbd2.jpg', 'x.jpeg', 'x.png', 'x.webp']) {
      const photo = BUCKET + file;
      expect(responsiveImage(photo)?.src).withContext(file).toBe(resizedImageUrl(photo, 960));
    }
  });

  it('leaves other files of the bucket alone', () => {
    for (const file of ['x.svg', 'x.gif', 'x', 'x.jpg?v=2', 'other/x.jpg', 'circuits/layouts/a.png', '..']) {
      expect(responsiveImage(BUCKET + file)).withContext(file).toBeNull();
    }
  });

  it('leaves other images alone', () => {
    expect(responsiveImage('https://upload.wikimedia.org/photo.jpg')).toBeNull();
    expect(responsiveImage('https://jenjqjjctlnbtekaehvz.supabase.co/storage/v1/object/public/category-images/circuits/layouts/a.png')).toBeNull();
    expect(responsiveImage('https://other.supabase.co/storage/v1/object/public/category-images/circuits/photos/a.jpg')).toBeNull();
    expect(responsiveImage(`${PHOTO}?v=2`)).toBeNull();
    expect(responsiveImage('assets/circuits/monza.png')).toBeNull();
  });
});
