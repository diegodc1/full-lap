import { brasiliaTime, runDuration } from './automation.model';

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

describe('runDuration', () => {
  it('shows seconds, then minutes and seconds', () => {
    expect(runDuration('2026-12-15T09:00:00', '2026-12-15T09:00:05')).toBe('5 s');
    expect(runDuration('2026-12-15T09:00:00', '2026-12-15T09:02:03')).toBe('2 min 3 s');
    expect(runDuration('2026-12-15T09:00:00', '2026-12-15T09:03:00')).toBe('3 min');
  });

  it('shows nothing while the run has not finished', () => {
    expect(runDuration('2026-12-15T09:00:00', null)).toBe('');
    expect(runDuration('2026-12-15T09:00:00', undefined)).toBe('');
  });
});
