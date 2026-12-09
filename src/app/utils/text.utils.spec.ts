import { foldText } from './text.utils';

describe('foldText', () => {
  it('drops accents, case and outer spaces', () => {
    expect(foldText('  Autódromo José Carlos PACE ')).toBe('autodromo jose carlos pace');
    expect(foldText(null)).toBe('');
  });
});
