export type Selection = ReadonlySet<string>;

export const toggled = (s: Selection, id: string): Selection =>
  s.has(id) ? without(s, [id]) : new Set([...s, id]);

export const withAll = (s: Selection, ids: string[]): Selection => new Set([...s, ...ids]);

export const without = (s: Selection, ids: string[]): Selection => {
  const gone = new Set(ids);
  return new Set([...s].filter(id => !gone.has(id)));
};
