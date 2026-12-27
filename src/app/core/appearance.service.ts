import { Injectable, computed, effect, inject } from '@angular/core';
import { GenreStyleService } from './genre-style.service';
import { ImagesService } from './images.service';
import { COVER_SIZES, FONTS } from './personalization';
import { SettingsService } from './settings.service';

export interface BackgroundLayer {
  css: string;
  blur: number;
  dim: number;
}

export const BACKGROUND_KEY = 'background';
export const genreImageKey = (id: string) => `genre-${id}`;

const gradient = (colors: readonly string[], angle = 160) => `linear-gradient(${angle}deg, ${colors[0]}, ${colors[1]})`;

/** Aplica al documento el tema, la tipografía, los tamaños y el fondo elegidos */
@Injectable({ providedIn: 'root' })
export class AppearanceService {
  private readonly settings = inject(SettingsService);
  private readonly genre = inject(GenreStyleService);
  private readonly images = inject(ImagesService);

  readonly accent = computed(() => this.genre.active()?.accent ?? this.settings.settings().appearance.accent);

  /** Fondo de la app: el del género que suena (si está activo) o el elegido en Configuración */
  readonly background = computed<BackgroundLayer | null>(() => {
    const { background } = this.settings.settings();
    const genre = this.genre.active();
    if (genre) {
      const image = this.images.get(genreImageKey(genre.family.id));
      return { css: image ? `url("${image}") center / cover` : gradient(genre.colors), blur: image ? background.blur : 0, dim: background.dim };
    }
    if (background.type === 'image') {
      const image = this.images.get(BACKGROUND_KEY);
      return image ? { css: `url("${image}") center / cover`, blur: background.blur, dim: background.dim } : null;
    }
    if (background.type === 'gradient') return { css: gradient(background.colors, background.angle), blur: 0, dim: background.dim };
    return null;
  });

  constructor() {
    effect(() => {
      const { appearance } = this.settings.settings();
      const root = document.documentElement;
      root.dataset['theme'] = appearance.mode;
      root.style.setProperty('--accent', this.accent());
      root.style.setProperty('--on-accent', readableOn(this.accent()));
      root.style.setProperty('--text-scale', String(appearance.textScale));
      root.style.setProperty('--card-min', `${COVER_SIZES.find((c) => c.id === appearance.coverSize)?.px ?? 170}px`);
      const font = FONTS.find((f) => f.id === appearance.font) ?? FONTS[0];
      root.style.setProperty('--font', font.stack);
      loadFont(font.google);
      root.classList.toggle('has-bg', !!this.background());
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', appearance.mode === 'dark' ? '#0b0b0f' : '#f7f7fa');
    });
  }
}

/** Negro o blanco, lo que se lea mejor sobre el color de acento */
export function readableOn(hex: string): string {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#000000' : '#ffffff';
}

function loadFont(family?: string): void {
  if (!family) return;
  const href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
  let link = document.getElementById('pm-font') as HTMLLinkElement | null;
  if (!link) {
    link = Object.assign(document.createElement('link'), { id: 'pm-font', rel: 'stylesheet' });
    document.head.appendChild(link);
  }
  if (link.href !== href) link.href = href;
}
