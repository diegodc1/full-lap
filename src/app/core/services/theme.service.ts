import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'fl-theme';
const BAR_COLORS: Record<Theme, string> = { light: '#EEF1F6', dark: '#061029' };

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  readonly theme = signal<Theme>(this.document.documentElement.classList.contains('fl-dark') ? 'dark' : 'light');
  readonly isDark = computed(() => this.theme() === 'dark');

  constructor() {
    this.paintBar(this.theme());
  }

  toggle(): void {
    this.apply(this.isDark() ? 'light' : 'dark');
  }

  private apply(theme: Theme): void {
    const root = this.document.documentElement;
    root.classList.remove('fl-light', 'fl-dark');
    root.classList.add(`fl-${theme}`);
    this.paintBar(theme);
    this.theme.set(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {}
  }

  private paintBar(theme: Theme): void {
    this.document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLORS[theme]);
  }
}
