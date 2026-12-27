import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject, input, resource } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CatalogService } from '../../core/catalog.service';
import { PlayerService } from '../../core/player.service';
import { CoverComponent } from '../../shared/cover.component';
import { MediaCardComponent } from '../../shared/media-card.component';
import { TrackListComponent } from '../../shared/track-list.component';

@Component({
  selector: 'app-artist',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CoverComponent, TrackListComponent, MediaCardComponent, DecimalPipe],
  template: `
    <div class="page">
      @if (data.value(); as d) {
        @if (d.artist) {
          <header class="detail-head">
            <app-cover class="detail-cover round" [src]="d.artist.image" [name]="d.artist.name" />
            <div class="detail-meta">
              <span class="kicker">Artista</span>
              <h1>{{ d.artist.name }}</h1>
              <p class="muted">{{ d.artist.followers | number }} seguidores · Popularidad {{ d.artist.popularity }}/100
                @if (d.artist.genres.length) { · {{ d.artist.genres.join(', ') }} }</p>
              <button type="button" class="btn play-all" (click)="player.playQueue(d.tracks, firstPlayable(d.tracks))" [disabled]="!d.tracks.length">
                <ion-icon name="play" /> Reproducir
              </button>
            </div>
          </header>
          <section class="section"><div class="section-head"><h2>Canciones</h2></div>
            <app-track-list [tracks]="d.tracks" (play)="player.playQueue(d.tracks, $event)" />
          </section>
          @if (d.albums.length) {
            <section class="section"><div class="section-head"><h2>Álbumes</h2></div>
              <div class="grid">
                @for (a of d.albums; track a.id) {
                  <app-media-card [title]="a.name" [subtitle]="a.releaseDate.slice(0, 4)" [image]="a.image" [link]="['/app/album', a.id]" />
                }
              </div>
            </section>
          }
        } @else {
          <p class="state">Este artista no existe.</p>
        }
      } @else if (data.error()) {
        <div class="state"><p>No se pudo cargar el artista.</p><button type="button" class="btn" (click)="data.reload()">Reintentar</button></div>
      } @else {
        <div class="skeleton detail-skeleton"></div>
      }
    </div>
  `,
})
export class ArtistPage {
  private readonly catalog = inject(CatalogService);
  readonly player = inject(PlayerService);
  readonly id = input.required<string>();
  readonly data = resource({ params: () => this.id(), loader: ({ params }) => this.catalog.artist(params) });

  firstPlayable(tracks: { previewUrl: string | null }[]): number {
    return Math.max(0, tracks.findIndex((t) => t.previewUrl));
  }
}
