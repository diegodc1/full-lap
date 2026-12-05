import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const root = document.documentElement;

  beforeEach(() => {
    root.classList.remove('fl-light', 'fl-dark');
    root.classList.add('fl-light');
    localStorage.removeItem('fl-theme');
  });

  afterEach(() => {
    root.classList.remove('fl-dark');
    root.classList.add('fl-light');
    localStorage.removeItem('fl-theme');
  });

  it('starts in the light theme', () => {
    expect(TestBed.inject(ThemeService).isDark()).toBeFalse();
  });

  it('switches the page to dark and back, and remembers the choice', () => {
    const theme = TestBed.inject(ThemeService);
    theme.toggle();
    expect(root.classList).toContain('fl-dark');
    expect(root.classList).not.toContain('fl-light');
    expect(localStorage.getItem('fl-theme')).toBe('dark');
    theme.toggle();
    expect(root.classList).toContain('fl-light');
    expect(localStorage.getItem('fl-theme')).toBe('light');
  });

  it('keeps a dark choice applied before the app started', () => {
    root.classList.replace('fl-light', 'fl-dark');
    expect(TestBed.inject(ThemeService).isDark()).toBeTrue();
  });
});
