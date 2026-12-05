import { buildSeasonOptions, currentSeasonYear } from './season-years';

describe('season-years', () => {
  it('builds options from 2025 up to currentYear + 1 and defaults to current year', () => {
    const now = new Date('2026-12-05T18:00:00Z');
    expect(currentSeasonYear(now)).toBe(2026);
    expect(buildSeasonOptions(now)).toEqual([
      { label: '2025', value: 2025 },
      { label: '2026', value: 2026 },
      { label: '2027', value: 2027 },
    ]);
  });
});
