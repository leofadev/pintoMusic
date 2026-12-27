import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { FavoritesService } from '../../core/favorites.service';
import { PlayerService } from '../../core/player.service';
import { TrackListComponent } from '../../shared/track-list.component';

@Component({
  selector: 'app-favorites',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [TrackListComponent, RouterLink],
  template: `
    <div class="page">
      <header class="detail-head">
        <div class="detail-cover liked-cover" aria-hidden="true"><ion-icon name="heart" /></div>
        <div class="detail-meta">
          <span class="kicker">Lista</span>
          <h1>Favoritos</h1>
          <p class="muted">{{ tracks().length }} canciones ·
            @if (auth.user()) { sincronizadas con tu cuenta } @else { guardadas en este navegador · <a routerLink="/login">inicia sesión</a> para sincronizarlas }
          </p>
          @if (tracks().length) {
            <button type="button" class="btn play-all" (click)="player.playQueue(tracks(), firstPlayable())"><ion-icon name="play" /> Reproducir</button>
          }
        </div>
      </header>
      @if (tracks().length) {
        <app-track-list [tracks]="tracks()" (play)="player.playQueue(tracks(), $event)" />
      } @else {
        <div class="state">
          <p>Aún no tienes favoritos. Toca el <ion-icon name="heart-outline" /> en cualquier canción del catálogo.</p>
          <a class="btn" routerLink="/app/inicio">Explorar música</a>
        </div>
      }
    </div>
  `,
})
export class FavoritesPage {
  private readonly catalog = inject(CatalogService);
  private readonly favorites = inject(FavoritesService);
  readonly auth = inject(AuthService);
  readonly player = inject(PlayerService);
  private readonly all = resource({ loader: () => this.catalog.load() });

  readonly tracks = computed(() => {
    const ids = this.favorites.ids();
    const tracks = this.all.value()?.tracks ?? [];
    return ids.map((id) => tracks.find((t) => t.id === id)).filter((t) => !!t);
  });

  firstPlayable(): number {
    return Math.max(0, this.tracks().findIndex((t) => t.previewUrl));
  }
}
