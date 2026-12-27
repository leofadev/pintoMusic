import { Injectable, effect, signal } from '@angular/core';
import { readJson, writeJson } from './storage';

export type ThemeMode = 'dark' | 'light';

export interface Accent {
  id: string;
  label: string;
  color: string;
}

// Colores de acento para personalizar la app
export const ACCENTS: Accent[] = [
  { id: 'verde', label: 'Verde', color: '#1ed760' },
  { id: 'oceano', label: 'Océano', color: '#38bdf8' },
  { id: 'violeta', label: 'Violeta', color: '#a78bfa' },
  { id: 'rosa', label: 'Rosa', color: '#f472b6' },
  { id: 'ambar', label: 'Ámbar', color: '#fbbf24' },
];

interface ThemePrefs {
  mode: ThemeMode;
  accent: string;
}

const KEY = 'pm-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly prefs = readJson<ThemePrefs>(KEY, { mode: 'dark', accent: 'verde' });
  readonly mode = signal<ThemeMode>(this.prefs.mode);
  readonly accent = signal<string>(this.prefs.accent);

  constructor() {
    // Aplica el tema al documento y lo guarda cada vez que cambia
    effect(() => {
      const mode = this.mode();
      const accent = ACCENTS.find((a) => a.id === this.accent()) ?? ACCENTS[0];
      const root = document.documentElement;
      root.dataset['theme'] = mode;
      root.style.setProperty('--accent', accent.color);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#0b0b0f' : '#f7f7fa');
      writeJson(KEY, { mode, accent: accent.id });
    });
  }

  toggleMode(): void {
    this.mode.update((m) => (m === 'dark' ? 'light' : 'dark'));
  }
}
