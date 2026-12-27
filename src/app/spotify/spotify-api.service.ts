import { Injectable, inject } from '@angular/core';
import { Track } from '../core/models';
import { SpotifyAuthService } from './spotify-auth.service';

const API = 'https://api.spotify.com/v1';

export interface SpotifyImage {
  url: string;
  width?: number | null;
}

interface SpotifyArtistRef {
  id?: string;
  name: string;
}

interface SpotifyTrack {
  id: string;
  name: string;
  uri: string;
  type: string;
  duration_ms: number;
  is_local?: boolean;
  artists: SpotifyArtistRef[];
  album?: { id?: string; name: string; images: SpotifyImage[] };
}

interface Page<T> {
  items: T[];
  next: string | null;
  total: number;
}

export interface SpotifyProfile {
  id: string;
  display_name: string;
  email?: string;
  product?: string;
  images?: SpotifyImage[];
}

export interface SpotifyPlaylist {
  id: string;
  name: string;
  description?: string;
  uri: string;
  images?: SpotifyImage[] | null;
  owner?: { display_name?: string };
}

// En /playlists/{id}/items cada elemento trae la canción en `item` (antes `track`)
interface PlaylistEntry {
  item?: SpotifyTrack | null;
  track?: SpotifyTrack | null;
}

export class SpotifyError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Imagen más pequeña que tenga al menos `min` px de ancho (o la primera disponible) */
export function pickImage(images: SpotifyImage[] | null | undefined, min = 160): string | undefined {
  if (!images?.length) return undefined;
  const sized = [...images].filter((i) => i.width).sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  return (sized.find((i) => (i.width ?? 0) >= min) ?? sized.at(-1) ?? images[0]).url;
}

export function toTrack(t: SpotifyTrack): Track {
  return {
    id: t.id,
    name: t.name,
    artist: t.artists.map((a) => a.name).join(', '),
    album: t.album?.name,
    albumId: t.album?.id,
    image: pickImage(t.album?.images, 64),
    durationMs: t.duration_ms,
    previewUrl: null,
    source: 'spotify',
    uri: t.uri,
    artistIds: t.artists.map((a) => a.id).filter((id): id is string => !!id),
  };
}

const isTrack = (t: SpotifyTrack | null | undefined): t is SpotifyTrack => !!t && t.type === 'track' && !t.is_local;

@Injectable({ providedIn: 'root' })
export class SpotifyApiService {
  private readonly auth = inject(SpotifyAuthService);

  private async request<T>(path: string, init: RequestInit = {}, retried = false): Promise<T> {
    const token = await this.auth.getAccessToken(retried);
    const res = await fetch(path.startsWith('http') ? path : `${API}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init.headers },
    });
    if (res.status === 401 && !retried) return this.request<T>(path, init, true);
    if (res.status === 204 || res.status === 202) return null as T;
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const message = (data as { error?: { message?: string } } | null)?.error?.message ?? `Error ${res.status}`;
      if (res.status === 403 && /registered|premium/i.test(message)) {
        throw new SpotifyError(
          /premium/i.test(message)
            ? 'Spotify exige una cuenta Premium para esta función.'
            : 'Esta cuenta no está autorizada en la app de Spotify (Dashboard → User Management).',
          403,
        );
      }
      if (res.status === 429) throw new SpotifyError('Spotify recibió demasiadas solicitudes. Espera un momento.', 429);
      throw new SpotifyError(message, res.status);
    }
    return data as T;
  }

  /** Recorre todas las páginas de un listado */
  private async all<T>(path: string): Promise<T[]> {
    const items: T[] = [];
    let next: string | null = path;
    while (next) {
      const page: Page<T> = await this.request<Page<T>>(next);
      items.push(...page.items);
      next = page.next;
    }
    return items;
  }

  private readonly genreCache = new Map<string, Promise<string[]>>();

  /** Géneros de un artista (se guardan en memoria para no repetir la consulta) */
  artistGenres(id: string): Promise<string[]> {
    if (!this.genreCache.has(id)) {
      const request = this.request<{ genres?: string[] }>(`/artists/${encodeURIComponent(id)}`)
        .then((a) => a.genres ?? [])
        .catch(() => {
          this.genreCache.delete(id);
          return [];
        });
      this.genreCache.set(id, request);
    }
    return this.genreCache.get(id)!;
  }

  me(): Promise<SpotifyProfile> {
    return this.request<SpotifyProfile>('/me');
  }

  playlists(): Promise<SpotifyPlaylist[]> {
    return this.all<SpotifyPlaylist>('/me/playlists?limit=50');
  }

  playlist(id: string): Promise<SpotifyPlaylist> {
    return this.request<SpotifyPlaylist>(`/playlists/${encodeURIComponent(id)}`);
  }

  private readonly tracksCache = new Map<string, { at: number; tracks: Promise<Track[]> }>();

  /** Canciones de una playlist (se reutilizan durante 5 minutos para no repetir la descarga) */
  playlistTracks(id: string): Promise<Track[]> {
    const cached = this.tracksCache.get(id);
    if (cached && Date.now() - cached.at < 5 * 60_000) return cached.tracks;
    const tracks = this.all<PlaylistEntry>(`/playlists/${encodeURIComponent(id)}/items?limit=50`).then((entries) =>
      entries.map((e) => e.item ?? e.track).filter(isTrack).map(toTrack),
    );
    tracks.catch(() => this.tracksCache.delete(id));
    this.tracksCache.set(id, { at: Date.now(), tracks });
    return tracks;
  }

  async likedTracks(): Promise<Track[]> {
    const entries = await this.all<{ track: SpotifyTrack }>('/me/tracks?limit=50');
    return entries.map((e) => e.track).filter(isTrack).map(toTrack);
  }

  async searchTracks(query: string): Promise<Track[]> {
    const params = new URLSearchParams({ q: query, type: 'track', limit: '20' });
    const res = await this.request<{ tracks: Page<SpotifyTrack> }>(`/search?${params}`);
    return res.tracks.items.filter(isTrack).map(toTrack);
  }

  /** Reproduce en el dispositivo indicado: un contexto (playlist) o una lista de canciones */
  play(deviceId: string, body: { context_uri?: string; uris?: string[]; offset?: { position: number } | { uri: string } }) {
    return this.request<null>(`/me/player/play?device_id=${encodeURIComponent(deviceId)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }
}
