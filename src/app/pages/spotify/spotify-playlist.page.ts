import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, input, resource, signal } from '@angular/core';
import { ImagesService } from '../../core/images.service';
import { Track } from '../../core/models';
import { PlayerService } from '../../core/player.service';
import { PlaylistsService, spotifyCoverKey } from '../../core/playlists.service';
import { ToastService } from '../../core/toast.service';
import { AddToListService } from '../../shared/add-to-list.service';
import { CoverComponent } from '../../shared/cover.component';
import { ListEdit, ListEditorComponent } from '../../shared/list-editor.component';
import { ListStyleBadgeComponent } from '../../shared/list-style-badge.component';
import { SpotifyLogoComponent } from '../../shared/spotify-logo.component';
import { TrackListComponent } from '../../shared/track-list.component';
import { SpotifyApiService } from '../../spotify/spotify-api.service';
import { SpotifyLibraryService } from '../../spotify/spotify-library.service';

const formatTotal = (tracks: Track[]): string => {
  const minutes = Math.round(tracks.reduce((s, t) => s + t.durationMs, 0) / 60000);
  return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
};

/** Una playlist de Spotify o, con `liked`, tus canciones que te gustan */
@Component({
  selector: 'app-spotify-playlist',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CoverComponent, TrackListComponent, SpotifyLogoComponent, ListEditorComponent, ListStyleBadgeComponent],
  template: `
    <div class="page">
      @if (view(); as v) {
        <header class="detail-head">
          @if (liked()) {
            <div class="detail-cover liked-cover" aria-hidden="true"><ion-icon name="heart" /></div>
          } @else {
            <app-cover class="detail-cover" [src]="v.image" [name]="v.name" />
          }
          <div class="detail-meta">
            <span class="kicker"><app-spotify-logo class="kicker-logo" /> Playlist @if (v.customized) { · personalizada }</span>
            <h1>{{ v.name }}</h1>
            @if (v.description) { <p class="muted desc" [innerHTML]="v.description"></p> }
            <p class="muted">{{ v.tracks.length }} canciones · {{ total() }}</p>
            @if (id(); as pid) {
              <app-list-style-badge [context]="{ type: 'spotify', id: pid }" [tracks]="v.tracks" [version]="overrides()[pid]" />
            }
            <div class="head-actions">
              <button type="button" class="btn play-all" (click)="play(0)" [disabled]="!v.tracks.length"><ion-icon name="play" /> Reproducir</button>
              @if (!liked()) {
                <button type="button" class="btn ghost" (click)="editing.set(!editing())"><ion-icon name="create-outline" /> Personalizar</button>
              }
              <button type="button" class="btn ghost" (click)="addToList.open(v.tracks)" [disabled]="!v.tracks.length"><ion-icon name="add" /> Copiar a una lista</button>
            </div>
          </div>
        </header>

        @if (editing() && id(); as pid) {
          <app-list-editor [initialName]="v.name" [initialDescription]="v.description" [initialGenre]="overrides()[pid]?.genre ?? ''" [placeholder]="v.originalName"
            [hasCustomImage]="!!images.get(coverKey(pid))" [upload]="uploadCover"
            note="Estos cambios solo se ven en Pinto Music; tu playlist en Spotify no cambia."
            (save)="save($event)" (cancel)="editing.set(false)" (clearImage)="images.remove(coverKey(pid))" (error)="toast.show($event, 'error')" />
          @if (v.customized) {
            <button type="button" class="btn ghost reset" (click)="reset()"><ion-icon name="refresh" /> Volver a la original</button>
          }
        }

        <app-track-list [tracks]="v.tracks" (play)="play($event)" />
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
  private readonly library = inject(SpotifyLibraryService);
  private readonly playlists = inject(PlaylistsService);
  readonly images = inject(ImagesService);
  readonly toast = inject(ToastService);
  readonly addToList = inject(AddToListService);
  /** id de la ruta /spotify/playlist/:id */
  readonly id = input<string>();
  readonly liked = input(false);
  readonly editing = signal(false);
  readonly coverKey = spotifyCoverKey;
  readonly overrides = this.playlists.overrides;

  readonly data = resource({
    params: () => ({ id: this.id(), liked: this.liked() }),
    loader: async ({ params }) => {
      if (params.liked || !params.id) return { playlist: null, tracks: await this.api.likedTracks() };
      const [playlist, tracks] = await Promise.all([this.api.playlist(params.id), this.api.playlistTracks(params.id)]);
      return { playlist, tracks };
    },
  });

  /** Datos a mostrar, con tus cambios aplicados */
  readonly view = computed(() => {
    const d = this.data.value();
    if (!d) return null;
    if (!d.playlist) return { name: 'Canciones que te gustan', originalName: '', description: '', image: undefined, uri: undefined, customized: false, tracks: d.tracks };
    const v = this.library.apply(d.playlist);
    return { ...v, originalName: d.playlist.name, image: v.image, tracks: d.tracks };
  });

  readonly total = computed(() => formatTotal(this.view()?.tracks ?? []));
  readonly errorText = computed(() => {
    const e = this.data.error();
    return `No se pudo cargar la playlist: ${e instanceof Error ? e.message : e}`;
  });

  readonly uploadCover = (file: File) => this.images.upload(spotifyCoverKey(this.id()!), file, 'cover');

  play(index: number): void {
    const v = this.view();
    // Con la playlist como contexto, Spotify sigue con el resto de canciones y respeta su cola
    if (v) void this.player.playSpotify(v.tracks, index, v.uri);
  }

  save(edit: ListEdit): void {
    const original = this.data.value()?.playlist;
    if (!original) return;
    this.playlists.setOverride(original.id, {
      name: edit.name && edit.name !== original.name ? edit.name : undefined,
      description: edit.description !== (original.description ?? '') ? edit.description : undefined,
      genre: edit.genre || undefined,
    });
    this.editing.set(false);
    this.toast.show('Cambios guardados en Pinto Music');
  }

  async reset(): Promise<void> {
    await this.playlists.clearOverride(this.id()!);
    this.editing.set(false);
    this.toast.show('Playlist restaurada');
  }
}
