import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, effect, input, output, signal } from '@angular/core';
import { GENRE_FAMILIES, NO_GENRE } from '../core/personalization';
import { ImagePickerComponent } from './image-picker.component';

export interface ListEdit {
  name: string;
  description: string;
  genre: string;
}

/** Formulario para editar nombre, descripción y portada de una lista */
@Component({
  selector: 'app-list-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [ImagePickerComponent],
  template: `
    <form class="editor" (submit)="submit($event)">
      <label class="field"><span>Nombre</span>
        <input [value]="name()" (input)="name.set($any($event.target).value)" maxlength="80" required [placeholder]="placeholder()" />
      </label>
      <label class="field"><span>Descripción</span>
        <textarea rows="2" maxlength="300" [value]="description()" (input)="description.set($any($event.target).value)" placeholder="Opcional"></textarea>
      </label>
      <label class="field"><span>Estilo de la lista</span>
        <select [value]="genre()" (change)="genre.set($any($event.target).value)">
          <option value="">Automático (por el nombre y los artistas)</option>
          @for (f of families; track f.id) { <option [value]="f.id" [selected]="genre() === f.id">{{ f.label }}</option> }
          <option [value]="noGenre" [selected]="genre() === noGenre">Sin estilo</option>
        </select>
        <small class="muted">Al reproducir esta lista, la app usa los colores y el fondo de este género.</small>
      </label>
      <div class="field"><span>Portada</span>
        <app-image-picker label="Elegir portada" [hasImage]="hasCustomImage()" [upload]="upload()" (clear)="clearImage.emit()" (error)="error.emit($event)" />
      </div>
      @if (note()) { <p class="muted small">{{ note() }}</p> }
      <div class="buttons">
        <button type="submit" class="btn"><ion-icon name="checkmark" /> Guardar</button>
        <button type="button" class="btn ghost" (click)="cancel.emit()">Cancelar</button>
      </div>
    </form>
  `,
  styles: `
    .editor { display: grid; gap: 12px; max-width: 560px; padding: 18px; margin-bottom: 22px; border-radius: 16px; background: var(--surface); border: 1px solid var(--border); }
    textarea { padding: 10px 14px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); font: inherit; resize: vertical; }
    textarea:focus, select:focus { outline: none; border-color: var(--accent); }
    select { height: 46px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); font: inherit; }
    option { background: var(--surface); color: var(--text); }
    .buttons { display: flex; gap: 8px; flex-wrap: wrap; }
    p { margin: 0; }
  `,
})
export class ListEditorComponent {
  readonly initialName = input('');
  readonly initialDescription = input('');
  readonly placeholder = input('');
  readonly initialGenre = input('');
  readonly hasCustomImage = input(false);
  readonly note = input('');
  readonly upload = input.required<(file: File) => Promise<void>>();
  readonly save = output<ListEdit>();
  readonly cancel = output<void>();
  readonly clearImage = output<void>();
  readonly error = output<string>();
  readonly name = signal('');
  readonly description = signal('');
  readonly genre = signal('');
  readonly families = GENRE_FAMILIES;
  readonly noGenre = NO_GENRE;

  constructor() {
    effect(() => {
      this.name.set(this.initialName());
      this.description.set(this.initialDescription());
      this.genre.set(this.initialGenre());
    });
  }

  submit(event: Event): void {
    event.preventDefault();
    this.save.emit({ name: this.name().trim(), description: this.description().trim(), genre: this.genre() });
  }
}
