import { formatWeekRange, isPastDay } from './date.utils';

describe('formatWeekRange', () => {
  const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);

  it('names the month once when the week stays in it', () => {
    expect(formatWeekRange(at(2026, 12, 1), at(2026, 12, 7))).toBe('01 a 07 de dezembro de 2026');
  });

  it('names both months when the week crosses into the next one', () => {
    expect(formatWeekRange(at(2026, 11, 30), at(2026, 12, 6))).toBe('30 de novembro a 06 de dezembro de 2026');
  });

  it('names both years when the week crosses into the next year', () => {
    expect(formatWeekRange(at(2026, 12, 29), at(2027, 1, 4))).toBe('29 de dezembro de 2026 a 04 de janeiro de 2027');
  });
});

describe('isPastDay', () => {
  const now = new Date(2026, 11, 6, 20, 0);

  it('is past only after the day is over, in local time', () => {
    expect(isPastDay('2026-12-05', now)).toBeTrue();
    expect(isPastDay('2026-12-06', now)).toBeFalse();
    expect(isPastDay('2026-12-07', now)).toBeFalse();
  });

  it('is not past without a date', () => {
    expect(isPastDay(null, now)).toBeFalse();
    expect(isPastDay('', now)).toBeFalse();
  });
});
