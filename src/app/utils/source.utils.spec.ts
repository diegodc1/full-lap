import { officialSite, sourceOf, webUrl } from './source.utils';

describe('source utils', () => {
  it('accepts only web links', () => {
    expect(webUrl('https://www.formula1.com')?.hostname).toBe('www.formula1.com');
    expect(webUrl('javascript:alert(1)')).toBeNull();
    expect(webUrl('not a url')).toBeNull();
    expect(webUrl(null)).toBeNull();
  });

  it('takes the source from the first row that names one with a valid link', () => {
    expect(sourceOf([
      { sourceName: null, sourceUrl: null },
      { sourceName: 'PaddockFan', sourceUrl: 'https://www.paddockfan.com' },
    ])).toEqual({ name: 'PaddockFan', url: 'https://www.paddockfan.com/' });
    expect(sourceOf([{ sourceName: 'X', sourceUrl: 'javascript:alert(1)' }])).toBeNull();
    expect(sourceOf([])).toBeNull();
  });

  it('names the official site after the host of the first valid official URL', () => {
    expect(officialSite(['ftp://x', 'https://www.fiaformulae.com/en/calendar'])).toEqual({
      name: 'fiaformulae.com',
      url: 'https://www.fiaformulae.com',
    });
    expect(officialSite([])).toBeNull();
    expect(officialSite(undefined)).toBeNull();
  });
});
