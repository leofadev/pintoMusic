import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ImagesService } from '../../core/images.service';
import { PlayerService } from '../../core/player.service';
import { PlaylistsService, listCoverKey } from '../../core/playlists.service';
import { ToastService } from '../../core/toast.service';
import { CoverComponent } from '../../shared/cover.component';
import { ListEdit, ListEditorComponent } from '../../shared/list-editor.component';
import { ListStyleBadgeComponent } from '../../shared/list-style-badge.component';
import { MoveEvent, TrackListComponent } from '../../shared/track-list.component';

/** Lista propia de Pinto Music: se puede renombrar, cambiar portada, ordenar y quitar canciones */
@Component({
  selector: 'app-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CoverComponent, TrackListComponent, ListEditorComponent, ListStyleBadgeComponent, RouterLink],
  template: `
    <div class="page">
      @if (list(); as l) {
        <header class="detail-head">
          <app-cover class="detail-cover" [src]="cover()" [name]="l.name" />
          <div class="detail-meta">
            <span class="kicker">Tu lista</span>
            <h1>{{ l.name }}</h1>
            @if (l.description) { <p class="muted desc">{{ l.description }}</p> }
            <p class="muted">{{ l.tracks.length }} canciones</p>
            <app-list-style-badge [context]="{ type: 'local', id: l.id }" [version]="l.updatedAt" />
            <div class="head-actions">
              <button type="button" class="btn play-all" (click)="play(0)" [disabled]="!l.tracks.length"><ion-icon name="play" /> Reproducir</button>
              <button type="button" class="btn ghost" (click)="editing.set(!editing())" [attr.aria-pressed]="editing()">
                <ion-icon name="create-outline" /> {{ editing() ? 'Listo' : 'Editar' }}
              </button>
              <button type="button" class="btn ghost" (click)="remove()"><ion-icon name="trash-outline" /> Eliminar</button>
            </div>
          </div>
        </header>

        @if (editing()) {
          <app-list-editor [initialName]="l.name" [initialDescription]="l.description" [initialGenre]="l.genre ?? ''" [hasCustomImage]="!!images.get(coverKey(l.id))"
            [upload]="uploadCover" note="Usa las flechas para ordenar las canciones o la papelera para quitarlas."
            (save)="save($event)" (cancel)="editing.set(false)" (clearImage)="images.remove(coverKey(l.id))" (error)="toast.show($event, 'error')" />
        }

        <app-track-list [tracks]="l.tracks" [editable]="editing()" (play)="play($event)"
          (remove)="playlists.removeTrack(l.id, $event)" (move)="move($event)"
          emptyText="Esta lista está vacía. Usa el botón + en cualquier canción para agregarla aquí." />
      } @else {
        <div class="state"><p>Esta lista no existe o fue eliminada.</p><a class="btn" routerLink="/app/biblioteca">Ir a tu biblioteca</a></div>
      }
    </div>
  `,
})
export class ListPage {
  readonly playlists = inject(PlaylistsService);
  readonly images = inject(ImagesService);
  readonly toast = inject(ToastService);
  private readonly player = inject(PlayerService);
  private readonly router = inject(Router);
  readonly id = input.required<string>();
  /** ?editar=1 abre la lista directamente en modo edición (al crearla) */
  readonly editar = input<string>();
  readonly editing = linkedSignal(() => !!this.editar());
  readonly coverKey = listCoverKey;

  readonly list = computed(() => this.playlists.lists().find((l) => l.id === this.id()));
  readonly cover = computed(() => (this.list() ? this.playlists.cover(this.list()!) : undefined));

  readonly uploadCover = (file: File) => this.images.upload(listCoverKey(this.id()), file, 'cover');

  play(index: number): void {
    const list = this.list();
    if (list) void this.player.playMixed(list.tracks, index, list.id);
  }

  move({ from, to }: MoveEvent): void {
    this.playlists.moveTrack(this.id(), from, to);
  }

  save(edit: ListEdit): void {
    this.playlists.update(this.id(), { name: edit.name || this.list()!.name, description: edit.description, genre: edit.genre });
    this.editing.set(false);
    this.toast.show('Lista guardada');
  }

  async remove(): Promise<void> {
    const list = this.list();
    if (!list || !confirm(`¿Eliminar la lista "${list.name}"? Esta acción no se puede deshacer.`)) return;
    await this.playlists.remove(list.id);
    this.toast.show('Lista eliminada');
    await this.router.navigateByUrl('/app/biblioteca');
  }
}
