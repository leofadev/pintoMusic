import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, input, output, signal } from '@angular/core';

/** Botón para elegir una imagen del dispositivo, con opción de quitarla */
@Component({
  selector: 'app-image-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <label class="pick" [class.busy]="busy()">
      <input type="file" accept="image/*" (change)="onFile($event)" [attr.aria-label]="label()" />
      <ion-icon name="camera" /> {{ busy() ? 'Subiendo…' : label() }}
    </label>
    @if (hasImage()) {
      <button type="button" class="clear" (click)="clear.emit()"><ion-icon name="trash-outline" /> Quitar</button>
    }
  `,
  styles: `
    :host { display: inline-flex; flex-wrap: wrap; gap: 8px; }
    .pick, .clear { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); font-size: 0.85rem; font-weight: 600; cursor: pointer; }
    .pick:hover, .clear:hover { border-color: var(--accent); }
    .pick:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
    .busy { opacity: 0.6; pointer-events: none; }
    input { position: absolute; width: 1px; height: 1px; opacity: 0; }
  `,
})
export class ImagePickerComponent {
  readonly label = input('Subir imagen');
  readonly hasImage = input(false);
  /** Recibe el archivo y devuelve una promesa mientras se procesa */
  readonly upload = input.required<(file: File) => Promise<void>>();
  readonly clear = output<void>();
  readonly error = output<string>();
  readonly busy = signal(false);

  async onFile(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    this.busy.set(true);
    try {
      await this.upload()(file);
    } catch (e) {
      this.error.emit((e as Error).message || 'No se pudo usar esa imagen');
    } finally {
      this.busy.set(false);
    }
  }
}
