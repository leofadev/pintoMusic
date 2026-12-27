// Opciones de personalización disponibles (valores por defecto y catálogos de opciones)

export type ThemeMode = 'dark' | 'light';
export type CoverSize = 'small' | 'medium' | 'large';
export type BackgroundType = 'default' | 'gradient' | 'image';
/** 'list': el estilo lo define la lista que suena; 'song': cada canción */
export type GenreMode = 'list' | 'song';
export type HomeSectionId = 'spotify-playlists' | 'my-lists' | 'albums' | 'artists' | 'tracks';

export interface Option<T extends string = string> {
  id: T;
  label: string;
}

export const ACCENTS = [
  { id: 'verde', label: 'Verde', color: '#1ed760' },
  { id: 'oceano', label: 'Océano', color: '#38bdf8' },
  { id: 'violeta', label: 'Violeta', color: '#a78bfa' },
  { id: 'rosa', label: 'Rosa', color: '#f472b6' },
  { id: 'ambar', label: 'Ámbar', color: '#fbbf24' },
  { id: 'rojo', label: 'Rojo', color: '#f87171' },
];

export interface FontOption extends Option {
  stack: string;
  /** Familia de Google Fonts que se carga al elegirla */
  google?: string;
}

export const FONTS: FontOption[] = [
  { id: 'inter', label: 'Inter', stack: "'Inter', system-ui, sans-serif", google: 'Inter:wght@400;600;700;800' },
  { id: 'poppins', label: 'Poppins', stack: "'Poppins', system-ui, sans-serif", google: 'Poppins:wght@400;600;700;800' },
  { id: 'grotesk', label: 'Space Grotesk', stack: "'Space Grotesk', system-ui, sans-serif", google: 'Space+Grotesk:wght@400;600;700' },
  { id: 'nunito', label: 'Nunito (redondeada)', stack: "'Nunito', system-ui, sans-serif", google: 'Nunito:wght@400;600;700;800' },
  { id: 'playfair', label: 'Playfair (elegante)', stack: "'Playfair Display', Georgia, serif", google: 'Playfair+Display:wght@400;600;700;800' },
  { id: 'mono', label: 'JetBrains Mono', stack: "'JetBrains Mono', ui-monospace, monospace", google: 'JetBrains+Mono:wght@400;600;700;800' },
  { id: 'sistema', label: 'Del sistema', stack: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
];

export const COVER_SIZES: (Option<CoverSize> & { px: number })[] = [
  { id: 'small', label: 'Pequeñas', px: 140 },
  { id: 'medium', label: 'Medianas', px: 170 },
  { id: 'large', label: 'Grandes', px: 215 },
];

export const GRADIENTS = [
  { id: 'aurora', label: 'Aurora', colors: ['#0f766e', '#4c1d95'] },
  { id: 'atardecer', label: 'Atardecer', colors: ['#f97316', '#9d174d'] },
  { id: 'oceano', label: 'Océano', colors: ['#0369a1', '#0f172a'] },
  { id: 'bosque', label: 'Bosque', colors: ['#166534', '#052e16'] },
  { id: 'neon', label: 'Neón', colors: ['#db2777', '#2563eb'] },
  { id: 'medianoche', label: 'Medianoche', colors: ['#1e1b4b', '#020617'] },
  { id: 'fuego', label: 'Fuego', colors: ['#dc2626', '#facc15'] },
  { id: 'lavanda', label: 'Lavanda', colors: ['#c4b5fd', '#f0abfc'] },
] as const;

export const HOME_SECTIONS: Option<HomeSectionId>[] = [
  { id: 'spotify-playlists', label: 'Tus playlists de Spotify' },
  { id: 'my-lists', label: 'Tus listas de Pinto Music' },
  { id: 'albums', label: 'Álbumes del catálogo' },
  { id: 'artists', label: 'Artistas del catálogo' },
  { id: 'tracks', label: 'Canciones del catálogo' },
];

export interface GenreFamily {
  id: string;
  label: string;
  /** Palabras que identifican el género en los nombres que da Spotify o el catálogo */
  keywords: string[];
  accent: string;
  colors: [string, string];
}

// El orden importa: "trap latino" debe caer en Latino antes que en Urbano
export const GENRE_FAMILIES: GenreFamily[] = [
  { id: 'latino', label: 'Reggaetón y urbano latino', keywords: ['reggaeton', 'reggaetón', 'reggueton', 'regueton', 'urbano latino', 'latin', 'latino', 'dembow', 'perreo'], accent: '#fb923c', colors: ['#c2410c', '#450a0a'] },
  { id: 'tropical', label: 'Salsa, cumbia y tropical', keywords: ['salsa', 'cumbia', 'merengue', 'bachata', 'vallenato', 'tropical'], accent: '#2dd4bf', colors: ['#0e7490', '#14532d'] },
  { id: 'urbano', label: 'Hip hop, rap y trap', keywords: ['hip hop', 'hip-hop', 'rap', 'trap', 'drill'], accent: '#facc15', colors: ['#713f12', '#0c0a09'] },
  { id: 'metal', label: 'Metal', keywords: ['metal', 'hardcore'], accent: '#d4d4d8', colors: ['#27272a', '#09090b'] },
  { id: 'rock', label: 'Rock', keywords: ['rock', 'punk', 'grunge'], accent: '#f87171', colors: ['#7f1d1d', '#111827'] },
  { id: 'electronica', label: 'Electrónica', keywords: ['electr', 'house', 'techno', 'edm', 'trance', 'dubstep', 'dance'], accent: '#38bdf8', colors: ['#1e3a8a', '#6b21a8'] },
  { id: 'reggae', label: 'Reggae', keywords: ['reggae', 'ska', 'dancehall', 'roots'], accent: '#4ade80', colors: ['#166534', '#854d0e'] },
  { id: 'jazz', label: 'Jazz, blues y soul', keywords: ['jazz', 'blues', 'soul', 'funk', 'r&b'], accent: '#fbbf24', colors: ['#78350f', '#1c1917'] },
  { id: 'clasica', label: 'Clásica', keywords: ['classical', 'clásica', 'clasica', 'orchestra', 'piano', 'baroque'], accent: '#e7e5e4', colors: ['#44403c', '#0c0a09'] },
  { id: 'indie', label: 'Indie y alternativo', keywords: ['indie', 'alternative', 'alternativ', 'shoegaze'], accent: '#a78bfa', colors: ['#4c1d95', '#1e1b4b'] },
  { id: 'pop', label: 'Pop', keywords: ['pop'], accent: '#f472b6', colors: ['#be185d', '#4c1d95'] },
];

/** Elección de estilo de una lista: '' = automático, 'none' = sin estilo, o el id de una familia */
export const NO_GENRE = 'none';

/** Familia que más se repite entre las canciones (cada una con sus géneros) */
export function majorityFamily(trackGenres: string[][]): GenreFamily | undefined {
  const counts = new Map<string, number>();
  for (const genres of trackGenres) {
    const family = genreFamilyOf(genres);
    if (family) counts.set(family.id, (counts.get(family.id) ?? 0) + 1);
  }
  const [best] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return best ? GENRE_FAMILIES.find((f) => f.id === best[0]) : undefined;
}

export function genreFamilyOf(genres: string[]): GenreFamily | undefined {
  const text = genres.map((g) => g.toLowerCase());
  return GENRE_FAMILIES.find((f) => text.some((g) => f.keywords.some((k) => g.includes(k))));
}

export interface GenreStyle {
  enabled: boolean;
  accent: string;
  colors: [string, string];
}

export interface Settings {
  profile: { name: string; bio: string };
  appearance: { mode: ThemeMode; accent: string; font: string; textScale: number; coverSize: CoverSize };
  background: { type: BackgroundType; colors: [string, string]; angle: number; blur: number; dim: number };
  home: { greeting: string; sections: { id: HomeSectionId; visible: boolean }[] };
  genres: { enabled: boolean; mode: GenreMode; styles: Record<string, GenreStyle> };
  catalog: { showWithSpotify: boolean };
}

export const DEFAULT_SETTINGS: Settings = {
  profile: { name: '', bio: '' },
  appearance: { mode: 'dark', accent: '#1ed760', font: 'inter', textScale: 1, coverSize: 'medium' },
  background: { type: 'default', colors: ['#0f766e', '#4c1d95'], angle: 160, blur: 0, dim: 45 },
  home: { greeting: '', sections: HOME_SECTIONS.map((s) => ({ id: s.id, visible: true })) },
  genres: {
    enabled: true,
    mode: 'list',
    styles: Object.fromEntries(GENRE_FAMILIES.map((f) => [f.id, { enabled: true, accent: f.accent, colors: [...f.colors] }])),
  },
  catalog: { showWithSpotify: false },
};
