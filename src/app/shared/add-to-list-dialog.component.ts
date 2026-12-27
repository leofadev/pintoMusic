import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ImagesService } from '../core/images.service';
import { PlaylistsService } from '../core/playlists.service';
import { ToastService } from '../core/toast.service';
import { AddToListService } from './add-to-list.service';
import { CoverComponent } from './cover.component';

@Component({
  selector: 'app-add-to-list-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CoverComponent],
  template: `
    <dialog #dialog (close)="service.close()" (click)="onBackdrop($event)" aria-labelledby="add-title">
      @let tracks = service.pending() ?? [];
      <div class="box">
        <header>
          <h2 id="add-title">Agregar a lista</h2>
          <button type="button" class="x" (click)="dialog.close()" aria-label="Cerrar"><ion-icon name="close" /></button>
        </header>
        <p class="muted">{{ tracks.length === 1 ? tracks[0].name + ' · ' + tracks[0].artist : tracks.length + ' canciones' }}</p>

        <form class="new" (submit)="createAndAdd($event)">
          <input [value]="newName()" (input)="newName.set($any($event.target).value)" placeholder="Nombre de la nueva lista" aria-label="Nombre de la nueva lista" />
          <button type="submit" class="btn"><ion-icon name="add" /> Crear</button>
        </form>

        <ul class="lists">
          @for (list of playlists.lists(); track list.id) {
            <li>
              <button type="button" (click)="addTo(list.id, list.name)">
                <app-cover class="mini" [src]="playlists.cover(list)" [name]="list.name" />
                <span><strong>{{ list.name }}</strong><small>{{ list.tracks.length }} canciones</small></span>
              </button>
            </li>
          } @empty {
            <li class="muted empty">Aún no tienes listas: crea la primera arriba.</li>
          }
        </ul>
      </div>
    </dialog>
  `,
  styles: `
    dialog { padding: 0; border: 0; border-radius: 18px; background: var(--surface); color: var(--text); width: min(420px, calc(100% - 24px)); box-shadow: 0 30px 80px -20px rgb(0 0 0 / 0.7); }
    dialog::backdrop { background: rgb(0 0 0 / 0.55); backdrop-filter: blur(3px); }
    .box { display: grid; gap: 12px; padding: 20px; }
    header { display: flex; align-items: center; justify-content: space-between; }
    h2 { margin: 0; font-size: 1.2rem; }
    p { margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .x { background: none; border: 0; color: var(--muted); font-size: 1.3rem; cursor: pointer; display: grid; }
    .new { display: flex; gap: 8px; }
    .new input { flex: 1; min-width: 0; height: 42px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); }
    .new input:focus { outline: none; border-color: var(--accent); }
    .new .btn { height: 42px; padding: 0 16px; }
    .lists { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; max-height: 50vh; overflow-y: auto; }
    .lists button { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px; border: 0; border-radius: 10px; background: none; color: inherit; text-align: left; cursor: pointer; }
    .lists button:hover, .lists button:focus-visible { background: var(--surface-2); }
    .lists span { display: grid; min-width: 0; }
    .lists strong { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lists small { color: var(--muted); }
    .mini { width: 44px; flex-shrink: 0; --cover-radius: 6px; }
    .empty { padding: 8px; }
  `,
})
export class AddToListDialogComponent {
  readonly service = inject(AddToListService);
  readonly playlists = inject(PlaylistsService);
  readonly images = inject(ImagesService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly newName = signal('');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.service.pending() && !el.open) el.showModal();
      if (!this.service.pending() && el.open) el.close();
    });
  }

  addTo(id: string, name: string): void {
    const added = this.playlists.addTracks(id, this.service.pending() ?? []);
    this.toast.show(added ? `Agregada a "${name}"` : `Ya estaba en "${name}"`);
    this.dialog().nativeElement.close();
  }

  createAndAdd(event: Event): void {
    event.preventDefault();
    const list = this.playlists.create(this.newName(), this.service.pending() ?? []);
    this.newName.set('');
    this.toast.show(`Lista "${list.name}" creada`);
    this.dialog().nativeElement.close();
    void this.router.navigate(['/app/lista', list.id]);
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.dialog().nativeElement.close();
  }
}
