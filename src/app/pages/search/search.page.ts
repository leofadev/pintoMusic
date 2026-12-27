import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject, resource, signal } from '@angular/core';
import { CatalogService } from '../../core/catalog.service';
import { ContentService } from '../../core/content.service';
import { PlayerService } from '../../core/player.service';
import { MediaCardComponent } from '../../shared/media-card.component';
import { SpotifyLogoComponent } from '../../shared/spotify-logo.component';
import { TrackListComponent } from '../../shared/track-list.component';
import { SpotifyApiService } from '../../spotify/spotify-api.service';
import { SpotifyAuthService } from '../../spotify/spotify-auth.service';

@Component({
  selector: 'app-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [MediaCardComponent, TrackListComponent, SpotifyLogoComponent],
  template: `
    <div class="page">
      <header class="hero compact"><h1>Buscar</h1></header>
      <label class="search">
        <ion-icon name="search" />
        <input type="search" placeholder="Canciones, artistas, álbumes o géneros" [value]="text()" (input)="onInput($event)"
          aria-label="Buscar" autofocus />
      </label>

      @if (!query()) {
        <p class="muted">{{ content.showCatalog() ? 'Escribe para buscar en el catálogo' + (spotifyAuth.connected() ? ' y en todo Spotify' : '') : 'Escribe para buscar en todo Spotify' }}.</p>
      } @else {
        @if (content.showCatalog() && results.value(); as r) {
          @if (!r.tracks.length && !r.artists.length && !r.albums.length) {
            <p class="muted">Sin resultados en el catálogo para "{{ query() }}".</p>
          }
          @if (r.tracks.length) {
            <section class="section"><div class="section-head"><h2>Canciones del catálogo</h2></div>
              <app-track-list [tracks]="r.tracks" (play)="player.playQueue(r.tracks, $event)" />
            </section>
          }
          @if (r.artists.length) {
            <section class="section"><div class="section-head"><h2>Artistas</h2></div>
              <div class="grid">
                @for (a of r.artists; track a.id) {
                  <app-media-card [round]="true" [title]="a.name" subtitle="Artista" [image]="a.image" [link]="['/app/artista', a.id]" />
                }
              </div>
            </section>
          }
          @if (r.albums.length) {
            <section class="section"><div class="section-head"><h2>Álbumes</h2></div>
              <div class="grid">
                @for (a of r.albums; track a.id) {
                  <app-media-card [title]="a.name" [subtitle]="a.genres.join(', ')" [image]="a.image" [link]="['/app/album', a.id]" />
                }
              </div>
            </section>
          }
        }

        @if (spotifyAuth.connected()) {
          <section class="section">
            <div class="section-head"><h2><app-spotify-logo class="inline-logo" /> En Spotify</h2></div>
            @let spotifyTracks = spotify.value();
            @if (spotify.isLoading()) {
              <p class="muted">Buscando en Spotify…</p>
            } @else if (spotify.error()) {
              <p class="muted">No se pudo buscar en Spotify: {{ errorText(spotify.error()) }}</p>
            } @else if (spotifyTracks) {
              <app-track-list [tracks]="spotifyTracks" (play)="player.playSpotify(spotifyTracks, $event)" />
            }
          </section>
        }
      }
    </div>
  `,
  styles: `
    .search { display: flex; align-items: center; gap: 10px; max-width: 520px; padding: 0 16px; height: 48px; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--border); margin-bottom: 24px; }
    .search:focus-within { border-color: var(--accent); }
    .search ion-icon { font-size: 1.2rem; color: var(--muted); }
    .search input { flex: 1; border: 0; background: none; color: var(--text); font: inherit; outline: none; }
    .inline-logo { width: 1.2rem; height: 1.2rem; vertical-align: -0.15em; }
  `,
})
export class SearchPage {
  private readonly catalog = inject(CatalogService);
  private readonly spotifyApi = inject(SpotifyApiService);
  readonly spotifyAuth = inject(SpotifyAuthService);
  readonly content = inject(ContentService);
  readonly player = inject(PlayerService);
  readonly text = signal('');
  readonly query = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  readonly results = resource({
    params: () => (this.content.showCatalog() ? this.query() : undefined),
    loader: ({ params }) => this.catalog.search(params),
  });

  readonly spotify = resource({
    params: () => (this.spotifyAuth.connected() && this.query() ? this.query() : undefined),
    loader: ({ params }) => this.spotifyApi.searchTracks(params),
  });

  onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.text.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.query.set(value.trim()), 300);
  }

  errorText(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
