import { Injectable, inject } from '@angular/core';
import { SpotifyApiService } from '../spotify/spotify-api.service';
import { SpotifyLibraryService } from '../spotify/spotify-library.service';
import { Track } from './models';
import { GENRE_FAMILIES, GenreFamily, NO_GENRE, genreFamilyOf, majorityFamily } from './personalization';
import { PlayContext } from './player.service';
import { PlaylistsService } from './playlists.service';

/** Cuántos artistas distintos se consultan para adivinar el género de una lista */
const MAX_ARTISTS = 8;

export interface ListGenreResult {
  family: GenreFamily | null;
  /** manual: lo elegiste tú; auto: detectado; none: elegiste "sin estilo" */
  source: 'manual' | 'auto' | 'none';
}

/** Género de una lista: el que elegiste o uno detectado por su nombre y sus artistas */
@Injectable({ providedIn: 'root' })
export class ListGenreService {
  private readonly playlists = inject(PlaylistsService);
  private readonly library = inject(SpotifyLibraryService);
  private readonly api = inject(SpotifyApiService);

  /** Lee la elección guardada (sin consultar a Spotify) */
  choice(context: PlayContext): string {
    return (context.type === 'local' ? this.playlists.get(context.id)?.genre : this.playlists.overrides()[context.id]?.genre) ?? '';
  }

  async resolve(context: PlayContext, knownTracks?: Track[]): Promise<ListGenreResult> {
    const choice = this.choice(context);
    if (choice === NO_GENRE) return { family: null, source: 'none' };
    const manual = GENRE_FAMILIES.find((f) => f.id === choice);
    if (manual) return { family: manual, source: 'manual' };

    const local = context.type === 'local' ? this.playlists.get(context.id) : undefined;
    const spotify = context.type === 'spotify' ? this.library.playlists().find((p) => p.id === context.id) : undefined;
    const texts = local ? [local.name, local.description] : spotify ? [this.library.apply(spotify).name, spotify.name, spotify.description ?? ''] : [];
    // Primero el nombre y la descripción: no hace falta consultar a Spotify
    const fromName = genreFamilyOf(texts.filter(Boolean));
    if (fromName) return { family: fromName, source: 'auto' };

    const tracks = local?.tracks ?? knownTracks ?? (await this.api.playlistTracks(context.id).catch(() => []));
    return { family: majorityFamily(await this.trackGenres(tracks)) ?? null, source: 'auto' };
  }

  /** Géneros por canción; para Spotify se consultan solo los artistas más frecuentes */
  private async trackGenres(tracks: Track[]): Promise<string[][]> {
    const counts = new Map<string, number>();
    for (const t of tracks) {
      const id = t.artistIds?.[0];
      if (t.source === 'spotify' && id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, MAX_ARTISTS);
    const genres = new Map(await Promise.all(top.map(async ([id]) => [id, await this.api.artistGenres(id)] as const)));
    return tracks.map((t) => (t.source === 'catalog' ? (t.genres ?? []) : (genres.get(t.artistIds?.[0] ?? '') ?? [])));
  }
}
