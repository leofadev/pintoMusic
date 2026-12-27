import { Injectable, effect, signal } from '@angular/core';
import { DEFAULT_SETTINGS, HOME_SECTIONS, Settings } from './personalization';
import { readJson, writeJson } from './storage';

const KEY = 'pm-settings';

/** Une lo guardado con los valores por defecto (por si se agregan opciones nuevas en el futuro) */
export function mergeSettings(saved: Partial<Settings> | null): Settings {
  const d = structuredClone(DEFAULT_SETTINGS);
  if (!saved) return d;
  const sections = saved.home?.sections?.filter((s) => HOME_SECTIONS.some((h) => h.id === s.id)) ?? [];
  const missing = d.home.sections.filter((s) => !sections.some((x) => x.id === s.id));
  return {
    profile: { ...d.profile, ...saved.profile },
    appearance: { ...d.appearance, ...saved.appearance },
    background: { ...d.background, ...saved.background },
    home: { ...d.home, ...saved.home, sections: [...sections, ...missing] },
    genres: { ...d.genres, ...saved.genres, styles: { ...d.genres.styles, ...saved.genres?.styles } },
    catalog: { ...d.catalog, ...saved.catalog },
  };
}

/** Toda la personalización de la app, guardada en este navegador */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly settings = signal<Settings>(mergeSettings(this.migrate()));

  constructor() {
    effect(() => writeJson(KEY, this.settings()));
  }

  /** Cambia una sección de la configuración, p. ej. update('appearance', { mode: 'light' }) */
  update<K extends keyof Settings>(section: K, changes: Partial<Settings[K]>): void {
    this.settings.update((s) => ({ ...s, [section]: { ...s[section], ...changes } }));
  }

  reset(section?: keyof Settings): void {
    const defaults = structuredClone(DEFAULT_SETTINGS);
    this.settings.update((s) => (section ? { ...s, [section]: defaults[section] } : defaults));
  }

  // Versiones anteriores guardaban solo el tema en 'pm-theme'
  private migrate(): Partial<Settings> | null {
    const saved = readJson<Partial<Settings> | null>(KEY, null);
    if (saved) return saved;
    const old = readJson<{ mode?: 'dark' | 'light'; accent?: string } | null>('pm-theme', null);
    if (!old) return null;
    const colors: Record<string, string> = { verde: '#1ed760', oceano: '#38bdf8', violeta: '#a78bfa', rosa: '#f472b6', ambar: '#fbbf24' };
    return { appearance: { ...DEFAULT_SETTINGS.appearance, mode: old.mode ?? 'dark', accent: colors[old.accent ?? ''] ?? '#1ed760' } };
  }
}
