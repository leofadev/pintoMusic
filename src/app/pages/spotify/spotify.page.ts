import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MediaCardComponent } from '../../shared/media-card.component';
import { CoverComponent } from '../../shared/cover.component';
import { SpotifyLogoComponent } from '../../shared/spotify-logo.component';
import { PlayerService } from '../../core/player.service';
import { pickImage } from '../../spotify/spotify-api.service';
import { SpotifyAuthService } from '../../spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../spotify/spotify-library.service';

@Component({
  selector: 'app-spotify',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [MediaCardComponent, CoverComponent, SpotifyLogoComponent, RouterLink],
  templateUrl: './spotify.page.html',
})
export class SpotifyPage {
  readonly auth = inject(SpotifyAuthService);
  readonly library = inject(SpotifyLibraryService);
  readonly player = inject(PlayerService);
  readonly pickImage = pickImage;

  playPlaylist(uri: string): void {
    void this.player.playSpotify([], 0, uri);
  }
}
