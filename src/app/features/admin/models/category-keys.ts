import { CategoryKey } from './admin.model';
import { Option } from './admin-options';
import { categoryLabel } from './import-labels';

/** The keys the API would list, from a fixed list and the keys already in use. */
export const toCategoryKeys = (options: Option[], used: string[]): CategoryKey[] =>
  options.map(o => ({ key: o.value, label: o.label, registered: used.includes(o.value), hasOfficialReader: false }));

/** A new category may take only a free key; an existing one keeps its own. */
export function keyChoices(keys: CategoryKey[], current: string | null): CategoryKey[] {
  if (!current) return keys.filter(k => !k.registered);
  const own = keys.find(k => k.key === current);
  return [own ?? { key: current, label: categoryLabel(current), registered: true, hasOfficialReader: false }];
}
