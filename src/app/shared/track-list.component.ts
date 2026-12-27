import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FavoritesService } from '../core/favorites.service';
import { Track } from '../core/models';
import { PlayerService, formatTime } from '../core/player.service';
import { ToastService } from '../core/toast.service';
import { CoverComponent } from './cover.component';

/** Lista de canciones: número o ecualizador si suena, portada, título, artista, álbum, favorito y duración */
@Component({
  selector: 'app-track-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CoverComponent],
  template: `
    <ol class="tracks" role="list">
      @for (track of tracks(); track track.uri ?? track.id; let i = $index) {
        @let current = player.isCurrent(track);
        @let unavailable = track.source === 'catalog' && !track.previewUrl;
        <li class="row" [class.current]="current" [class.unavailable]="unavailable">
          <button type="button" class="hit" (click)="play.emit(i)" [disabled]="unavailable"
            [attr.aria-label]="(current && player.playing() ? 'Sonando: ' : 'Reproducir ') + track.name + ', ' + track.artist">
            <span class="num">
              @if (current && player.playing()) {
                <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
              } @else {
                <span class="n">{{ i + 1 }}</span><ion-icon class="p" name="play" />
              }
            </span>
            @if (showCover()) {
              <app-cover class="cover" [src]="track.image" [name]="track.album ?? track.name" />
            }
            <span class="meta">
              <span class="name">{{ track.name }}</span>
              <span class="artist">{{ track.artist }}@if (unavailable) { · <em>sin audio</em> }</span>
            </span>
            @if (showAlbum()) {
              <span class="album">{{ track.album }}</span>
            }
          </button>
          @if (track.source === 'catalog') {
            <button type="button" class="fav" [class.on]="favorites.has(track.id)" (click)="toggleFavorite(track)"
              [attr.aria-label]="(favorites.has(track.id) ? 'Quitar de favoritos: ' : 'Agregar a favoritos: ') + track.name"
              [attr.aria-pressed]="favorites.has(track.id)">
              <ion-icon [name]="favorites.has(track.id) ? 'heart' : 'heart-outline'" />
            </button>
          } @else {
            <span class="fav-space"></span>
          }
          <span class="time">{{ format(track.durationMs / 1000) }}</span>
        </li>
      } @empty {
        <li class="empty">No hay canciones para mostrar.</li>
      }
    </ol>
  `,
  styles: `
    .tracks { list-style: none; margin: 0; padding: 0; }
    .row { display: grid; grid-template-columns: 1fr 40px 52px; align-items: center; border-radius: 10px; transition: background 0.2s; }
    .row:hover, .row:focus-within { background: var(--surface-2); }
    .row.current .name { color: var(--accent); }
    .row.unavailable { opacity: 0.5; }
    .hit { display: grid; grid-template-columns: 32px auto 1fr minmax(0, 0.8fr); align-items: center; gap: 12px; padding: 8px 10px; background: none; border: 0; color: inherit; text-align: left; cursor: pointer; min-width: 0; font: inherit; }
    .hit:disabled { cursor: not-allowed; }
    .num { display: grid; place-items: center; color: var(--muted); font-variant-numeric: tabular-nums; }
    .num .p { display: none; font-size: 1rem; color: var(--text); }
    .row:hover .hit:not(:disabled) .n { display: none; }
    .row:hover .hit:not(:disabled) .p { display: block; }
    .cover { width: 42px; --cover-radius: 6px; }
    .meta { display: flex; flex-direction: column; min-width: 0; }
    .name, .artist, .album { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name { font-weight: 600; }
    .artist, .album, .time { color: var(--muted); font-size: 0.86rem; }
    .time { text-align: right; padding-right: 12px; font-variant-numeric: tabular-nums; }
    .fav { background: none; border: 0; color: var(--muted); font-size: 1.15rem; cursor: pointer; display: grid; place-items: center; padding: 6px; border-radius: 50%; }
    .fav:hover { color: var(--text); }
    .fav.on { color: var(--accent); }
    .eq { display: inline-flex; gap: 2px; align-items: flex-end; height: 14px; }
    .eq i { width: 3px; background: var(--accent); animation: eq 0.9s ease-in-out infinite; }
    .eq i:nth-child(2) { animation-delay: -0.3s; }
    .eq i:nth-child(3) { animation-delay: -0.6s; }
    @keyframes eq { 0%, 100% { height: 4px; } 50% { height: 14px; } }
    .empty { color: var(--muted); padding: 16px 10px; }
    @media (max-width: 720px) {
      .hit { grid-template-columns: 24px auto 1fr; gap: 10px; }
      .album { display: none; }
      .row { grid-template-columns: 1fr 36px 44px; }
    }
    @media (prefers-reduced-motion: reduce) { .eq i { animation: none; height: 10px; } }
  `,
})
export class TrackListComponent {
  readonly player = inject(PlayerService);
  readonly favorites = inject(FavoritesService);
  private readonly toast = inject(ToastService);
  readonly tracks = input.required<Track[]>();
  readonly showAlbum = input(true);
  readonly showCover = input(true);
  readonly play = output<number>();
  readonly format = formatTime;

  toggleFavorite(track: Track): void {
    const added = this.favorites.toggle(track);
    this.toast.show(added ? `"${track.name}" agregada a favoritos` : `"${track.name}" quitada de favoritos`);
  }
}
