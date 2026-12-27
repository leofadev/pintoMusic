import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { PlayerService } from '../../core/player.service';
import { MediaCardComponent } from '../../shared/media-card.component';
import { TrackListComponent } from '../../shared/track-list.component';
import { pickImage } from '../../spotify/spotify-api.service';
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
  readonly player = inject(PlayerService);
  readonly auth = inject(AuthService);
  readonly spotifyAuth = inject(SpotifyAuthService);
  readonly library = inject(SpotifyLibraryService);
  readonly pickImage = pickImage;

  readonly catalog = resource({ loader: () => this.catalogService.load() });
  readonly title = computed(() => `${greeting()}${this.auth.user() ? `, ${this.auth.user()!.name}` : ''}`);
  readonly topPlaylists = computed(() => this.library.playlists().slice(0, 6));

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
