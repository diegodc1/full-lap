import { CategoryKey } from './admin.model';
import { keyChoices, toCategoryKeys } from './category-keys';
import { categoryLabel, rememberCategoryLabels } from './import-labels';

const key = (k: string, registered: boolean, hasOfficialReader = false): CategoryKey =>
  ({ key: k, label: k.toLowerCase(), registered, hasOfficialReader });

describe('category keys', () => {
  const keys = [key('FORMULA1', true, true), key('TURISMO_NACIONAL', false), key('COPA_HB20', false, true)];

  it('offers only the free keys when creating', () => {
    expect(keyChoices(keys, null).map(k => k.key)).toEqual(['TURISMO_NACIONAL', 'COPA_HB20']);
  });

  it('offers only the current key when editing', () => {
    expect(keyChoices(keys, 'FORMULA1')).toEqual([keys[0]]);
  });

  it('keeps an edited key the API no longer lists', () => {
    expect(keyChoices(keys, 'DRIFT')).toEqual([{ key: 'DRIFT', label: 'DRIFT', registered: true, hasOfficialReader: false }]);
  });

  it('marks the keys already in use', () => {
    const built = toCategoryKeys([{ value: 'FORMULA1', label: 'Fórmula 1' }, { value: 'WEC', label: 'WEC' }], ['FORMULA1']);
    expect(built).toEqual([
      { key: 'FORMULA1', label: 'Fórmula 1', registered: true, hasOfficialReader: false },
      { key: 'WEC', label: 'WEC', registered: false, hasOfficialReader: false },
    ]);
  });
});

describe('categoryLabel', () => {
  it('prefers the local name, then the API label, then the fallback', () => {
    rememberCategoryLabels([{ key: 'FORMULA1', label: 'F1 da API' }, { key: 'TURISMO_NACIONAL', label: 'Turismo Nacional' }]);
    expect(categoryLabel('FORMULA1')).toBe('Fórmula 1');
    expect(categoryLabel('TURISMO_NACIONAL')).toBe('Turismo Nacional');
    expect(categoryLabel('SEM_NOME', 'Outra')).toBe('Outra');
  });
});
