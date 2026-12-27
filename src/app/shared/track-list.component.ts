import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject, input, output } from '@angular/core';
import { FavoritesService } from '../core/favorites.service';
import { Track, trackKey } from '../core/models';
import { PlayerService, formatTime } from '../core/player.service';
import { ToastService } from '../core/toast.service';
import { AddToListService } from './add-to-list.service';
import { CoverComponent } from './cover.component';

export interface MoveEvent {
  from: number;
  to: number;
}

/** Lista de canciones: número o ecualizador si suena, portada, título, artista, álbum, acciones y duración */
@Component({
  selector: 'app-track-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CoverComponent],
  template: `
    <ol class="tracks" role="list" [class.editing]="editable()">
      @for (track of tracks(); track key(track); let i = $index, last = $last) {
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
          <span class="actions">
            @if (editable()) {
              <button type="button" class="act" (click)="move.emit({ from: i, to: i - 1 })" [disabled]="i === 0" [attr.aria-label]="'Subir ' + track.name"><ion-icon name="arrow-up" /></button>
              <button type="button" class="act" (click)="move.emit({ from: i, to: i + 1 })" [disabled]="last" [attr.aria-label]="'Bajar ' + track.name"><ion-icon name="arrow-down" /></button>
              <button type="button" class="act danger" (click)="remove.emit(i)" [attr.aria-label]="'Quitar de la lista: ' + track.name"><ion-icon name="trash-outline" /></button>
            } @else {
              <button type="button" class="act" (click)="addToList.open([track])" [attr.aria-label]="'Agregar a una lista: ' + track.name" title="Agregar a una lista"><ion-icon name="add" /></button>
              @if (track.source === 'catalog') {
                <button type="button" class="act" [class.on]="favorites.has(track.id)" (click)="toggleFavorite(track)"
                  [attr.aria-label]="(favorites.has(track.id) ? 'Quitar de favoritos: ' : 'Agregar a favoritos: ') + track.name"
                  [attr.aria-pressed]="favorites.has(track.id)">
                  <ion-icon [name]="favorites.has(track.id) ? 'heart' : 'heart-outline'" />
                </button>
              }
            }
          </span>
          <span class="time">{{ format(track.durationMs / 1000) }}</span>
        </li>
      } @empty {
        <li class="empty">{{ emptyText() }}</li>
      }
    </ol>
  `,
  styles: `
    .tracks { list-style: none; margin: 0; padding: 0; }
    .row { display: grid; grid-template-columns: 1fr auto 52px; align-items: center; border-radius: 10px; transition: background 0.2s; }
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
    .actions { display: flex; gap: 2px; }
    .act { background: none; border: 0; color: var(--muted); font-size: 1.15rem; cursor: pointer; display: grid; place-items: center; padding: 6px; border-radius: 50%; }
    .act:hover:not(:disabled) { color: var(--text); background: var(--surface-2); }
    .act:disabled { opacity: 0.3; cursor: default; }
    .act.on { color: var(--accent); }
    .act.danger:hover { color: #ff6b6b; }
    /* El botón "+" aparece al pasar el puntero (siempre visible en pantallas táctiles) */
    .tracks:not(.editing) .act:not(.on) { opacity: 0; }
    .tracks:not(.editing) .row:hover .act, .tracks:not(.editing) .row:focus-within .act { opacity: 1; }
    @media (hover: none) { .tracks:not(.editing) .act:not(.on) { opacity: 1; } }
    .eq { display: inline-flex; gap: 2px; align-items: flex-end; height: 14px; }
    .eq i { width: 3px; background: var(--accent); animation: eq 0.9s ease-in-out infinite; }
    .eq i:nth-child(2) { animation-delay: -0.3s; }
    .eq i:nth-child(3) { animation-delay: -0.6s; }
    @keyframes eq { 0%, 100% { height: 4px; } 50% { height: 14px; } }
    .empty { color: var(--muted); padding: 16px 10px; }
    @media (max-width: 720px) {
      .hit { grid-template-columns: 24px auto 1fr; gap: 10px; }
      .album { display: none; }
      .row { grid-template-columns: 1fr auto 44px; }
      .act { padding: 4px; }
    }
    @media (prefers-reduced-motion: reduce) { .eq i { animation: none; height: 10px; } }
  `,
})
export class TrackListComponent {
  readonly player = inject(PlayerService);
  readonly favorites = inject(FavoritesService);
  readonly addToList = inject(AddToListService);
  private readonly toast = inject(ToastService);
  readonly tracks = input.required<Track[]>();
  readonly showAlbum = input(true);
  readonly showCover = input(true);
  /** Modo edición: botones para ordenar y quitar canciones */
  readonly editable = input(false);
  readonly emptyText = input('No hay canciones para mostrar.');
  readonly play = output<number>();
  readonly remove = output<number>();
  readonly move = output<MoveEvent>();
  readonly format = formatTime;
  readonly key = trackKey;

  toggleFavorite(track: Track): void {
    const added = this.favorites.toggle(track);
    this.toast.show(added ? `"${track.name}" agregada a favoritos` : `"${track.name}" quitada de favoritos`);
  }
}
