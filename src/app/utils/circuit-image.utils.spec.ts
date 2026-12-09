import { environment } from '../../environments/environment';
import { circuitImageUrl, circuitPhoto, layoutCredit, layoutImageSources } from './circuit-image.utils';

describe('circuitImageUrl', () => {
  it('uses an https address as it is and drops plain http, like the stored layout', () => {
    expect(circuitImageUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(circuitImageUrl('http://cdn.example.com/a.png')).toBeNull();
  });

  it('serves uploads from the API host', () => {
    const origin = new URL(environment.apiUrl).origin;
    expect(circuitImageUrl('/api/uploads/a.png')).toBe(`${origin}/api/uploads/a.png`);
  });

  it('keeps older paths under the site assets', () => {
    expect(circuitImageUrl('/circuits/interlagos.png')).toBe('assets/circuits/interlagos.png');
    expect(circuitImageUrl('circuits/interlagos.png')).toBe('assets/circuits/interlagos.png');
  });

  it('returns nothing for an empty or unsafe value', () => {
    expect(circuitImageUrl(null)).toBeNull();
    expect(circuitImageUrl('  ')).toBeNull();
    expect(circuitImageUrl('https://')).toBeNull();
    expect(circuitImageUrl('javascript:alert(1)')).toMatch(/^assets\//);
  });
});

describe('layoutImageSources', () => {
  it('tries the stored layout before the local asset', () => {
    expect(layoutImageSources({ layoutImageUrl: 'https://cdn.example.com/l.webp', pathImage: '/circuits/a.png' }))
      .toEqual(['https://cdn.example.com/l.webp', 'assets/circuits/a.png']);
  });

  it('falls back to pathImage and skips layouts that are not https', () => {
    expect(layoutImageSources({ layoutImageUrl: null, pathImage: '/circuits/a.png' })).toEqual(['assets/circuits/a.png']);
    expect(layoutImageSources({ layoutImageUrl: 'http://cdn.example.com/l.webp', pathImage: '' })).toEqual([]);
  });

  it('lists the same address once', () => {
    const url = 'https://cdn.example.com/l.webp';
    expect(layoutImageSources({ layoutImageUrl: url, pathImage: url })).toEqual([url]);
  });
});

describe('circuitPhoto', () => {
  const photo = {
    photoUrl: 'https://cdn.example.com/p.webp',
    photoCredit: ' Jane Doe ',
    photoLicense: 'CC BY-SA 4.0',
    photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:P.jpg',
  };

  it('needs the photo, the author and the licence', () => {
    expect(circuitPhoto(photo)).toEqual({
      src: 'https://cdn.example.com/p.webp',
      author: 'Jane Doe',
      license: 'CC BY-SA 4.0',
      authorUrl: 'https://commons.wikimedia.org/wiki/File:P.jpg',
    });
    expect(circuitPhoto({ ...photo, photoCredit: ' ' })).toBeNull();
    expect(circuitPhoto({ ...photo, photoLicense: null })).toBeNull();
    expect(circuitPhoto({ ...photo, photoUrl: 'http://cdn.example.com/p.webp' })).toBeNull();
  });

  it('links the author only to an https page', () => {
    expect(circuitPhoto({ ...photo, photoSourceUrl: 'javascript:alert(1)' })?.authorUrl).toBeNull();
    expect(circuitPhoto({ ...photo, photoSourceUrl: 'http://example.com' })?.authorUrl).toBeNull();
  });
});

describe('layoutCredit', () => {
  const layout = { layoutCredit: ' Will Pittenger ', layoutLicense: 'CC BY-SA 3.0', layoutSourceUrl: 'https://commons.wikimedia.org/wiki/File:Interlagos.svg' };

  it('needs the author and the licence', () => {
    expect(layoutCredit(layout)).toEqual({ author: 'Will Pittenger', license: 'CC BY-SA 3.0', authorUrl: layout.layoutSourceUrl });
    expect(layoutCredit({ ...layout, layoutLicense: ' ' })).toBeNull();
    expect(layoutCredit({})).toBeNull();
  });

  it('links only to an https page', () => {
    expect(layoutCredit({ ...layout, layoutSourceUrl: 'javascript:alert(1)' })?.authorUrl).toBeNull();
  });
});
