// Imágenes personalizadas (foto de perfil, portadas, fondos) guardadas en IndexedDB:
// localStorage se llenaría rápido con imágenes.
const DB = 'pinto-music';
const STORE = 'images';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const imageStore = {
  get: (key: string) => run<string | undefined>('readonly', (s) => s.get(key) as IDBRequest<string | undefined>),
  set: (key: string, dataUrl: string) => run('readwrite', (s) => s.put(dataUrl, key)),
  delete: (key: string) => run('readwrite', (s) => s.delete(key)),
  async all(): Promise<Record<string, string>> {
    const [keys, values] = await Promise.all([
      run<IDBValidKey[]>('readonly', (s) => s.getAllKeys()),
      run<string[]>('readonly', (s) => s.getAll()),
    ]);
    return Object.fromEntries(keys.map((k, i) => [String(k), values[i]]));
  },
  clear: () => run('readwrite', (s) => s.clear()),
};

/** Reduce la imagen (lado mayor = `max` px) y la convierte a JPEG/WebP para que ocupe poco */
export async function resizeImage(file: File, max = 600, quality = 0.85): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo no es una imagen');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = canvas.toDataURL('image/webp', quality);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality);
}
