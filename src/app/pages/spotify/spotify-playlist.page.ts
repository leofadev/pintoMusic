import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, computed, inject, input, resource } from '@angular/core';
import { PlayerService } from '../../core/player.service';
import { Track } from '../../core/models';
import { CoverComponent } from '../../shared/cover.component';
import { SpotifyLogoComponent } from '../../shared/spotify-logo.component';
import { TrackListComponent } from '../../shared/track-list.component';
import { SpotifyApiService, pickImage } from '../../spotify/spotify-api.service';

const formatTotal = (tracks: Track[]): string => {
  const minutes = Math.round(tracks.reduce((s, t) => s + t.durationMs, 0) / 60000);
  return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
};

/** Una playlist de Spotify o, con `liked`, tus canciones que te gustan */
@Component({
  selector: 'app-spotify-playlist',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CoverComponent, TrackListComponent, SpotifyLogoComponent],
  template: `
    <div class="page">
      @if (data.value(); as d) {
        <header class="detail-head">
          @if (liked()) {
            <div class="detail-cover liked-cover" aria-hidden="true"><ion-icon name="heart" /></div>
          } @else {
            <app-cover class="detail-cover" [src]="d.image" [name]="d.name" />
          }
          <div class="detail-meta">
            <span class="kicker"><app-spotify-logo class="kicker-logo" /> Playlist</span>
            <h1>{{ d.name }}</h1>
            @if (d.description) { <p class="muted desc" [innerHTML]="d.description"></p> }
            <p class="muted">{{ d.tracks.length }} canciones · {{ total() }}</p>
            <button type="button" class="btn play-all" (click)="play(0)" [disabled]="!d.tracks.length"><ion-icon name="play" /> Reproducir</button>
          </div>
        </header>
        <app-track-list [tracks]="d.tracks" (play)="play($event)" />
      } @else if (data.error()) {
        <div class="state"><p>{{ errorText() }}</p><button type="button" class="btn" (click)="data.reload()">Reintentar</button></div>
      } @else {
        <div class="skeleton detail-skeleton"></div>
      }
    </div>
  `,
})
export class SpotifyPlaylistPage {
  private readonly api = inject(SpotifyApiService);
  private readonly player = inject(PlayerService);
  /** id de la ruta /spotify/playlist/:id */
  readonly id = input<string>();
  readonly liked = input(false);

  readonly data = resource({
    params: () => ({ id: this.id(), liked: this.liked() }),
    loader: async ({ params }) => {
      if (params.liked || !params.id) {
        return { name: 'Canciones que te gustan', description: '', image: undefined, uri: undefined, tracks: await this.api.likedTracks() };
      }
      const [playlist, tracks] = await Promise.all([this.api.playlist(params.id), this.api.playlistTracks(params.id)]);
      return { name: playlist.name, description: playlist.description ?? '', image: pickImage(playlist.images, 300), uri: playlist.uri, tracks };
    },
  });

  readonly total = computed(() => formatTotal(this.data.value()?.tracks ?? []));
  readonly errorText = computed(() => {
    const e = this.data.error();
    return `No se pudo cargar la playlist: ${e instanceof Error ? e.message : e}`;
  });

  play(index: number): void {
    const d = this.data.value();
    if (!d) return;
    // Con la playlist como contexto, Spotify sigue con el resto de canciones y respeta su cola
    void this.player.playSpotify(d.tracks, index, d.uri);
  }
}
