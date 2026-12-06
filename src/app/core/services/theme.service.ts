import { Injectable, effect, signal } from '@angular/core';

export type ThemeId = 'midnight' | 'paper' | 'forest';

export interface ThemeOption {
  id: ThemeId;
  label: string;
  swatch: string;
}

const THEME_STORAGE_KEY = 'focusstage_theme';

export const THEME_OPTIONS: readonly ThemeOption[] = [
  { id: 'midnight', label: 'Midnight', swatch: '#818cf8' },
  { id: 'paper', label: 'Paper', swatch: '#c2410c' },
  { id: 'forest', label: 'Forest', swatch: '#34d399' },
];

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  readonly themes = THEME_OPTIONS;
  readonly activeTheme = signal<ThemeId>(this.loadSavedTheme());
  readonly zenMode = signal<boolean>(false);
  readonly shortcutsOpen = signal<boolean>(false);

  constructor() {
    effect(() => {
      const theme = this.activeTheme();
      document.documentElement.setAttribute('data-theme', theme);
      this.saveTheme(theme);
    });
  }

  setTheme(theme: ThemeId): void {
    this.activeTheme.set(theme);
  }

  toggleZenMode(): void {
    this.zenMode.update((value) => !value);
  }

  setZenMode(enabled: boolean): void {
    this.zenMode.set(enabled);
  }

  toggleShortcuts(): void {
    this.shortcutsOpen.update((value) => !value);
  }

  closeShortcuts(): void {
    this.shortcutsOpen.set(false);
  }

  private loadSavedTheme(): ThemeId {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'midnight' || saved === 'paper' || saved === 'forest') {
        return saved;
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
    return 'midnight';
  }

  private saveTheme(theme: ThemeId): void {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }
}
