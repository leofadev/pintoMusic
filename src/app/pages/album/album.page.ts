import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { PlayerService } from '../../core/player.service';
import { CoverComponent } from '../../shared/cover.component';
import { TrackListComponent } from '../../shared/track-list.component';

@Component({
  selector: 'app-album',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CoverComponent, TrackListComponent, RouterLink],
  template: `
    <div class="page">
      @if (data.value(); as d) {
        @if (d.album) {
          <header class="detail-head">
            <app-cover class="detail-cover" [src]="d.album.image" [name]="d.album.name" />
            <div class="detail-meta">
              <span class="kicker">Álbum</span>
              <h1>{{ d.album.name }}</h1>
              <p class="muted">
                @if (d.artist) { <a [routerLink]="['/app/artista', d.artist.id]">{{ d.artist.name }}</a> · }
                {{ d.album.releaseDate.slice(0, 4) }} · {{ d.tracks.length }} canciones en el catálogo
              </p>
              <button type="button" class="btn play-all" (click)="player.playQueue(d.tracks, firstPlayable(d.tracks))" [disabled]="!d.tracks.length">
                <ion-icon name="play" /> Reproducir
              </button>
            </div>
          </header>
          <app-track-list [tracks]="d.tracks" [showAlbum]="false" [showCover]="false" (play)="player.playQueue(d.tracks, $event)" />
        } @else {
          <p class="state">Este álbum no existe.</p>
        }
      } @else if (data.error()) {
        <div class="state"><p>No se pudo cargar el álbum.</p><button type="button" class="btn" (click)="data.reload()">Reintentar</button></div>
      } @else {
        <div class="skeleton detail-skeleton"></div>
      }
    </div>
  `,
})
export class AlbumPage {
  private readonly catalog = inject(CatalogService);
  readonly player = inject(PlayerService);
  readonly id = input.required<string>();
  readonly data = resource({ params: () => this.id(), loader: ({ params }) => this.catalog.album(params) });

  firstPlayable(tracks: { previewUrl: string | null }[]): number {
    return Math.max(0, tracks.findIndex((t) => t.previewUrl));
  }
}
