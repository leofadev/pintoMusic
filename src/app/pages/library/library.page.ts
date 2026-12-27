import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ContentService } from '../../core/content.service';
import { FavoritesService } from '../../core/favorites.service';
import { ImagesService } from '../../core/images.service';
import { PlayerService } from '../../core/player.service';
import { PlaylistsService } from '../../core/playlists.service';
import { MediaCardComponent } from '../../shared/media-card.component';
import { SpotifyLibraryService } from '../../spotify/spotify-library.service';

/** Todo lo tuyo en un lugar: listas propias, favoritos y playlists de Spotify */
@Component({
  selector: 'app-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [MediaCardComponent, RouterLink],
  template: `
    <div class="page">
      <header class="hero compact"><h1>Tu biblioteca</h1></header>

      <section class="section">
        <div class="section-head"><h2>Tus listas</h2><span class="muted small">Solo en Pinto Music</span></div>
        <div class="grid">
          <button type="button" class="create-card" (click)="create()"><ion-icon name="add" /><strong>Crear lista</strong></button>
          @for (l of playlists.lists(); track l.id) {
            <app-media-card [title]="l.name" [subtitle]="l.tracks.length + ' canciones'" [image]="playlists.cover(l)"
              [link]="['/app/lista', l.id]" [playable]="l.tracks.length > 0" (play)="player.playMixed(l.tracks, 0, l.id)" />
          }
        </div>
      </section>

      @if (content.spotifyConnected()) {
        <section class="section">
          <div class="section-head"><h2>Spotify</h2></div>
          <div class="grid">
            <a class="liked-card" routerLink="/app/spotify/me-gusta"><ion-icon name="heart" /><strong>Canciones que te gustan</strong></a>
            @for (p of library.view(); track p.id) {
              <app-media-card [title]="p.name" [subtitle]="'De ' + (p.owner?.display_name ?? 'Spotify')" [image]="p.image"
                [link]="['/app/spotify/playlist', p.id]" [playable]="true" (play)="player.playSpotify([], 0, p.uri)" />
            }
          </div>
        </section>
      } @else {
        <a class="banner" routerLink="/app/spotify"><strong>Conecta tu Spotify</strong><span>para ver aquí tus playlists.</span></a>
      }

      @if (content.showCatalog()) {
        <section class="section">
          <div class="section-head"><h2>Catálogo</h2></div>
          <div class="grid">
            <a class="liked-card fav-card" routerLink="/app/favoritos"><ion-icon name="heart" /><strong>Favoritos</strong><small>{{ favorites.count() }} canciones del catálogo</small></a>
          </div>
        </section>
      }
    </div>
  `,
})
export class LibraryPage {
  readonly playlists = inject(PlaylistsService);
  readonly images = inject(ImagesService);
  readonly library = inject(SpotifyLibraryService);
  readonly favorites = inject(FavoritesService);
  readonly content = inject(ContentService);
  readonly player = inject(PlayerService);
  private readonly router = inject(Router);

  create(): void {
    const list = this.playlists.create();
    void this.router.navigate(['/app/lista', list.id], { queryParams: { editar: 1 } });
  }
}
