import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Album, Artist, Track } from './models';

interface RawTrack {
  id: string | number;
  name: string;
  album_id: string | number;
  artist_id: string | number;
  duration_ms: string;
  preview_url: string | null;
}

interface RawAlbum {
  id: string | number;
  name: string;
  image: string;
  artist_id: string | number;
  release_date: string;
  total_tracks: string;
  genres: string | string[];
}

interface RawArtist {
  id: string | number;
  name: string;
  image: string;
  followers: string;
  popularity: string;
  genres: string | string[];
}

interface Catalog {
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
}

/** Los géneros llegan como lista (["pop", " electronica"]) o como texto tipo "['pop', ' electronica']" */
export function parseGenres(raw: string | string[] | null | undefined): string[] {
  let list: unknown = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw.replace(/'/g, '"'));
    } catch {
      return [];
    }
  }
  return Array.isArray(list) ? list.map((g) => String(g).trim()).filter(Boolean) : [];
}

/** Solo los MP3 de muestra de Spotify se pueden reproducir; otros enlaces (p. ej. YouTube Music) no */
export function playablePreview(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const { hostname } = new URL(url);
    return hostname === 'p.scdn.co' || url.endsWith('.mp3') ? url : null;
  } catch {
    return null;
  }
}

export function normalizeCatalog(rawTracks: RawTrack[], rawAlbums: RawAlbum[], rawArtists: RawArtist[]): Catalog {
  const artists: Artist[] = rawArtists.map((a) => ({
    id: String(a.id),
    name: a.name,
    image: a.image,
    followers: Number(a.followers) || 0,
    popularity: Number(a.popularity) || 0,
    genres: parseGenres(a.genres),
  }));
  const albums: Album[] = rawAlbums.map((a) => ({
    id: String(a.id),
    name: a.name,
    image: a.image,
    artistId: String(a.artist_id),
    releaseDate: a.release_date,
    totalTracks: Number(a.total_tracks) || 0,
    genres: parseGenres(a.genres),
  }));
  const artistById = new Map(artists.map((a) => [a.id, a]));
  const albumById = new Map(albums.map((a) => [a.id, a]));

  const tracks: Track[] = rawTracks.map((t) => {
    const album = albumById.get(String(t.album_id));
    const artist = artistById.get(String(t.artist_id));
    return {
      id: String(t.id),
      name: t.name,
      artist: artist?.name ?? 'Artista desconocido',
      artistId: String(t.artist_id),
      album: album?.name,
      albumId: String(t.album_id),
      image: album?.image,
      durationMs: Number(t.duration_ms) || 0,
      previewUrl: playablePreview(t.preview_url),
      source: 'catalog',
      genres: [...new Set([...(album?.genres ?? []), ...(artist?.genres ?? [])])],
    };
  });
  return { tracks, albums, artists };
}

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Catálogo público de la API del proyecto (no requiere iniciar sesión). Se descarga una sola vez. */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private catalog?: Promise<Catalog>;

  private async get<T>(path: string): Promise<T> {
    const res = await fetch(`${environment.musicApi}${path}`);
    if (!res.ok) throw new Error(`Error ${res.status} al cargar ${path}`);
    return res.json() as Promise<T>;
  }

  load(): Promise<Catalog> {
    this.catalog ??= Promise.all([
      this.get<RawTrack[]>('/tracks'),
      this.get<RawAlbum[]>('/albums'),
      this.get<RawArtist[]>('/artists'),
    ])
      .then(([t, al, ar]) => normalizeCatalog(t, al, ar))
      .catch((error) => {
        this.catalog = undefined; // Permite reintentar
        throw error;
      });
    return this.catalog;
  }

  async album(id: string) {
    const { albums, tracks, artists } = await this.load();
    const album = albums.find((a) => a.id === id);
    return {
      album,
      artist: artists.find((a) => a.id === album?.artistId),
      tracks: tracks.filter((t) => t.albumId === id),
    };
  }

  async artist(id: string) {
    const { albums, tracks, artists } = await this.load();
    return {
      artist: artists.find((a) => a.id === id),
      albums: albums.filter((a) => a.artistId === id),
      tracks: tracks.filter((t) => t.artistId === id),
    };
  }

  async search(query: string) {
    const q = normalize(query.trim());
    const { albums, tracks, artists } = await this.load();
    if (!q) return { tracks: [], albums: [], artists: [] };
    const has = (...fields: (string | undefined)[]) => fields.some((f) => f && normalize(f).includes(q));
    return {
      tracks: tracks.filter((t) => has(t.name, t.artist, t.album)),
      albums: albums.filter((a) => has(a.name, ...a.genres)),
      artists: artists.filter((a) => has(a.name, ...a.genres)),
    };
  }
}
