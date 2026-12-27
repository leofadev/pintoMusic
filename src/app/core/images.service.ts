import { Injectable, signal } from '@angular/core';
import { imageStore, resizeImage } from './image-store';

export const IMAGE_SIZES = { cover: 600, avatar: 400, background: 1920 } as const;

/** Mantiene en memoria las imágenes personalizadas para usarlas en la interfaz */
@Injectable({ providedIn: 'root' })
export class ImagesService {
  private readonly images = signal<Record<string, string>>({});
  readonly ready = imageStore.all().then(
    (all) => this.images.set(all),
    () => undefined, // Sin IndexedDB: la app funciona sin imágenes propias
  );

  get(key: string): string | undefined {
    return this.images()[key];
  }

  async upload(key: string, file: File, kind: keyof typeof IMAGE_SIZES): Promise<void> {
    const dataUrl = await resizeImage(file, IMAGE_SIZES[kind], kind === 'background' ? 0.8 : 0.85);
    await imageStore.set(key, dataUrl);
    this.images.update((all) => ({ ...all, [key]: dataUrl }));
  }

  async remove(key: string): Promise<void> {
    await imageStore.delete(key);
    this.images.update(({ [key]: _, ...rest }) => rest);
  }

  async clear(): Promise<void> {
    await imageStore.clear();
    this.images.set({});
  }
}
