import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { ContentService } from '../../core/content.service';
import { ImagesService } from '../../core/images.service';
import { PlayerService } from '../../core/player.service';
import { PlaylistsService } from '../../core/playlists.service';
import { ProfileService } from '../../core/profile.service';
import { SettingsService } from '../../core/settings.service';
import { MediaCardComponent } from '../../shared/media-card.component';
import { TrackListComponent } from '../../shared/track-list.component';
import { SpotifyAuthService } from '../../spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../spotify/spotify-library.service';

function greeting(date = new Date()): string {
  const h = date.getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MediaCardComponent, TrackListComponent, RouterLink],
  templateUrl: './home.page.html',
})
export class HomePage {
  private readonly catalogService = inject(CatalogService);
  private readonly settings = inject(SettingsService);
  private readonly profile = inject(ProfileService);
  readonly player = inject(PlayerService);
  readonly content = inject(ContentService);
  readonly spotifyAuth = inject(SpotifyAuthService);
  readonly library = inject(SpotifyLibraryService);
  readonly playlists = inject(PlaylistsService);
  readonly images = inject(ImagesService);

  readonly catalog = resource({
    params: () => (this.content.showCatalog() ? true : undefined),
    loader: () => this.catalogService.load(),
  });

  /** Saludo: el tuyo (con {nombre}) o uno según la hora */
  readonly title = computed(() => {
    const name = this.profile.name();
    const custom = this.settings.settings().home.greeting.trim();
    if (custom) return custom.replace(/\{nombre\}/gi, name).replace(/\s+([,!.])/g, '$1').trim();
    return `${greeting()}${name ? `, ${name}` : ''}`;
  });

  readonly subtitle = computed(() =>
    this.content.spotifyConnected()
      ? 'Tu música de Spotify, a tu estilo.'
      : 'Escucha las muestras del catálogo o conecta tu Spotify para oír tus playlists completas.',
  );

  /** Secciones visibles en el orden elegido en Configuración */
  readonly sections = computed(() => {
    const catalogIds = ['albums', 'artists', 'tracks'];
    return this.settings
      .settings()
      .home.sections.filter((s) => s.visible)
      .filter((s) => this.content.showCatalog() || !catalogIds.includes(s.id))
      .map((s) => s.id);
  });

  readonly topPlaylists = computed(() => this.library.view().slice(0, 12));

  async playAlbum(albumId: string): Promise<void> {
    const { tracks } = await this.catalogService.album(albumId);
    this.player.playQueue(tracks, Math.max(0, tracks.findIndex((t) => t.previewUrl)));
  }

  async playArtist(artistId: string): Promise<void> {
    const { tracks } = await this.catalogService.artist(artistId);
    this.player.playQueue(tracks, Math.max(0, tracks.findIndex((t) => t.previewUrl)));
  }

  playPlaylist(uri: string): void {
    void this.player.playSpotify([], 0, uri);
  }
}
