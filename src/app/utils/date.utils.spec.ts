import { formatDateInfo, formatTime, formatWeekRange, isPastDay } from './date.utils';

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

describe('formatDateInfo', () => {
  const formats = (date: string) => ({
    day: formatDateInfo(date, 'day'),
    month: formatDateInfo(date, 'month'),
    monthLong: formatDateInfo(date, 'monthLong'),
    weekday: formatDateInfo(date, 'weekday'),
    year: formatDateInfo(date, 'year'),
    full: formatDateInfo(date, 'full'),
    dayMonthLong: formatDateInfo(date, 'dayMonthLong'),
  });

  it('formats each part of a race day in pt-BR', () => {
    expect(formats('2026-03-08')).toEqual({
      day: '08', month: 'MAR.', monthLong: 'MARÇO', weekday: 'Domingo', year: '2026', full: '08/03/2026', dayMonthLong: '08 de março',
    });
  });

  it('reads a date with time as it is', () => {
    expect(formatDateInfo('2026-11-08T17:00:00', 'full')).toBe('08/11/2026');
  });

  it('returns an empty text for a missing date', () => {
    expect(formatDateInfo(null as unknown as string, 'day')).toBe('');
  });

  it('returns an empty text for an invalid date instead of throwing', () => {
    const empty = { day: '', month: '', monthLong: '', weekday: '', year: '', full: '', dayMonthLong: '' };
    expect(formats('')).toEqual(empty);
    expect(formats('T12:00:00')).toEqual(empty);
    expect(formats('não é data')).toEqual(empty);
  });
});

describe('formatTime', () => {
  it('formats the hour of a session', () => {
    expect(formatTime('2026-03-08T15:05:00')).toBe('15:05');
  });

  it('returns an empty text for an invalid date', () => {
    expect(formatTime('não é data')).toBe('');
  });
});
