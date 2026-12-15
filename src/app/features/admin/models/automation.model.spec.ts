import { brasiliaTime } from './automation.model';

describe('brasiliaTime', () => {
  it('reads a time without zone as Brasília', () => {
    expect(brasiliaTime('2026-12-15T09:05:00')).toBe('15/12/2026, 09:05');
  });

  it('converts a UTC instant to Brasília', () => {
    expect(brasiliaTime('2026-12-15T12:05:00Z')).toBe('15/12/2026, 09:05');
  });

  it('shows nothing for a missing or broken time', () => {
    expect(brasiliaTime(null)).toBe('');
    expect(brasiliaTime('ontem')).toBe('');
  });
});
