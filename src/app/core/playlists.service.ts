import { Injectable, effect, inject, signal } from '@angular/core';
import { ImagesService } from './images.service';
import { Track, trackKey } from './models';
import { readJson, writeJson } from './storage';

export interface LocalList {
  id: string;
  name: string;
  description: string;
  tracks: Track[];
  /** Estilo elegido: '' automático, 'none' sin estilo o el id de un género */
  genre?: string;
  createdAt: number;
  updatedAt: number;
}

/** Cambios propios sobre una playlist de Spotify (solo se ven en Pinto Music) */
export interface PlaylistOverride {
  name?: string;
  description?: string;
  genre?: string;
}

const LISTS_KEY = 'pm-lists';
const OVERRIDES_KEY = 'pm-spotify-overrides';
export const listCoverKey = (id: string) => `list-${id}`;
export const spotifyCoverKey = (id: string) => `spotify-${id}`;

/** Listas propias de Pinto Music y personalización de tus playlists de Spotify */
@Injectable({ providedIn: 'root' })
export class PlaylistsService {
  private readonly images = inject(ImagesService);
  readonly lists = signal<LocalList[]>(readJson<LocalList[]>(LISTS_KEY, []));
  readonly overrides = signal<Record<string, PlaylistOverride | undefined>>(readJson(OVERRIDES_KEY, {}));

  constructor() {
    effect(() => writeJson(LISTS_KEY, this.lists()));
    effect(() => writeJson(OVERRIDES_KEY, this.overrides()));
  }

  /** Portada elegida o, si no hay, la de su primera canción con imagen */
  cover(list: LocalList): string | undefined {
    return this.images.get(listCoverKey(list.id)) ?? list.tracks.find((t) => t.image)?.image;
  }

  get(id: string): LocalList | undefined {
    return this.lists().find((l) => l.id === id);
  }

  create(name = '', tracks: Track[] = []): LocalList {
    const now = Date.now();
    const list: LocalList = {
      id: crypto.randomUUID().slice(0, 8),
      name: name.trim() || `Mi lista n.º ${this.lists().length + 1}`,
      description: '',
      tracks: dedupe(tracks),
      createdAt: now,
      updatedAt: now,
    };
    this.lists.update((lists) => [list, ...lists]);
    return list;
  }

  update(id: string, changes: Partial<Pick<LocalList, 'name' | 'description' | 'tracks' | 'genre'>>): void {
    this.lists.update((lists) => lists.map((l) => (l.id === id ? { ...l, ...changes, updatedAt: Date.now() } : l)));
  }

  async remove(id: string): Promise<void> {
    this.lists.update((lists) => lists.filter((l) => l.id !== id));
    await this.images.remove(listCoverKey(id));
  }

  /** Agrega canciones al final; devuelve cuántas eran nuevas */
  addTracks(id: string, tracks: Track[]): number {
    const list = this.get(id);
    if (!list) return 0;
    const existing = new Set(list.tracks.map(trackKey));
    const fresh = dedupe(tracks).filter((t) => !existing.has(trackKey(t)));
    if (fresh.length) this.update(id, { tracks: [...list.tracks, ...fresh] });
    return fresh.length;
  }

  removeTrack(id: string, index: number): void {
    const list = this.get(id);
    if (list) this.update(id, { tracks: list.tracks.filter((_, i) => i !== index) });
  }

  moveTrack(id: string, from: number, to: number): void {
    const list = this.get(id);
    if (!list || to < 0 || to >= list.tracks.length) return;
    const tracks = [...list.tracks];
    tracks.splice(to, 0, ...tracks.splice(from, 1));
    this.update(id, { tracks });
  }

  setOverride(playlistId: string, changes: PlaylistOverride): void {
    this.overrides.update((all) => ({ ...all, [playlistId]: { ...all[playlistId], ...changes } }));
  }

  async clearOverride(playlistId: string): Promise<void> {
    this.overrides.update(({ [playlistId]: _, ...rest }) => rest);
    await this.images.remove(spotifyCoverKey(playlistId));
  }
}

function dedupe(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  return tracks.filter((t) => !seen.has(trackKey(t)) && seen.add(trackKey(t)));
}
