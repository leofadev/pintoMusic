import { Injectable, computed, inject, resource } from '@angular/core';
import { SpotifyApiService } from '../spotify/spotify-api.service';
import { ListGenreService } from './list-genre.service';
import { GENRE_FAMILIES, GenreFamily, GenreStyle, genreFamilyOf } from './personalization';
import { PlayerService } from './player.service';
import { PlaylistsService } from './playlists.service';
import { SettingsService } from './settings.service';

export interface ActiveGenreStyle extends GenreStyle {
  family: GenreFamily;
}

/** Decide el estilo (color y fondo) según la lista que suena o, si no hay, según la canción */
@Injectable({ providedIn: 'root' })
export class GenreStyleService {
  private readonly player = inject(PlayerService);
  private readonly settings = inject(SettingsService);
  private readonly spotifyApi = inject(SpotifyApiService);
  private readonly listGenre = inject(ListGenreService);
  private readonly playlists = inject(PlaylistsService);

  /** Género de la lista que suena (modo "por lista") */
  readonly list = resource({
    params: () => {
      const { enabled, mode } = this.settings.settings().genres;
      const context = this.player.context();
      if (!enabled || mode !== 'list' || !context) return undefined;
      // Se vuelve a calcular si cambias el estilo o el nombre de la lista
      const version = context.type === 'local' ? this.playlists.get(context.id) : this.playlists.overrides()[context.id];
      return { context, version };
    },
    loader: ({ params }) => {
      const queue = this.player.queue();
      return this.listGenre.resolve(params.context, queue.length ? queue : undefined);
    },
  });

  private readonly songGenres = resource({
    params: () => {
      const track = this.player.current();
      if (!track || !this.settings.settings().genres.enabled) return undefined;
      return { genres: track.genres, artistId: track.artistIds?.[0] };
    },
    loader: async ({ params }) => (params.genres?.length ? params.genres : params.artistId ? this.spotifyApi.artistGenres(params.artistId) : []),
  });

  private readonly songFamily = computed(() => genreFamilyOf(this.songGenres.value() ?? []));

  /** Familia aplicada: la de la lista (si se detectó o la elegiste) o, si no, la de la canción */
  readonly family = computed<GenreFamily | undefined>(() => {
    const list = this.list.value();
    if (list?.source === 'none') return undefined;
    return list?.family ?? this.songFamily();
  });

  /** De dónde salió el estilo, para explicarlo en Configuración */
  readonly origin = computed<'lista' | 'canción' | null>(() => {
    if (!this.family()) return null;
    return this.list.value()?.family ? 'lista' : 'canción';
  });

  readonly active = computed<ActiveGenreStyle | null>(() => {
    const { genres } = this.settings.settings();
    const family = this.family();
    if (!genres.enabled || !family) return null;
    const style = genres.styles[family.id];
    return style?.enabled ? { ...style, family } : null;
  });

  readonly families = GENRE_FAMILIES;
}
