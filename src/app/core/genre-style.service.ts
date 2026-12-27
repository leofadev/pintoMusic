import { Injectable, computed, inject, resource } from '@angular/core';
import { SpotifyApiService } from '../spotify/spotify-api.service';
import { GENRE_FAMILIES, GenreFamily, GenreStyle, genreFamilyOf } from './personalization';
import { PlayerService } from './player.service';
import { SettingsService } from './settings.service';

export interface ActiveGenreStyle extends GenreStyle {
  family: GenreFamily;
}

/** Detecta el género de la canción que suena para cambiar el color y el fondo de la app */
@Injectable({ providedIn: 'root' })
export class GenreStyleService {
  private readonly player = inject(PlayerService);
  private readonly settings = inject(SettingsService);
  private readonly spotifyApi = inject(SpotifyApiService);

  private readonly genres = resource({
    params: () => {
      const track = this.player.current();
      if (!track || !this.settings.settings().genres.enabled) return undefined;
      return { genres: track.genres, artistId: track.artistIds?.[0] };
    },
    loader: async ({ params }) => (params.genres?.length ? params.genres : params.artistId ? this.spotifyApi.artistGenres(params.artistId) : []),
  });

  /** Familia detectada para la canción actual (aunque su estilo esté apagado) */
  readonly family = computed(() => genreFamilyOf(this.genres.value() ?? []));

  readonly active = computed<ActiveGenreStyle | null>(() => {
    const { genres } = this.settings.settings();
    const family = this.family();
    if (!genres.enabled || !family) return null;
    const style = genres.styles[family.id];
    return style?.enabled ? { ...style, family } : null;
  });

  readonly families = GENRE_FAMILIES;
}
