import { Injectable, signal } from '@angular/core';
import { Track } from '../core/models';

/** Abre el diálogo "Agregar a lista" desde cualquier parte de la app */
@Injectable({ providedIn: 'root' })
export class AddToListService {
  readonly pending = signal<Track[] | null>(null);

  open(tracks: Track[]): void {
    this.pending.set(tracks);
  }

  close(): void {
    this.pending.set(null);
  }
}
