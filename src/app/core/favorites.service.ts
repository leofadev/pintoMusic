import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { Track } from './models';
import { readJson, writeJson } from './storage';

interface ServerFavorite {
  track_id: number | string;
}

/**
 * Favoritos del catálogo. Se guardan en el navegador para todos (también sin cuenta);
 * con sesión iniciada, además se envían al servidor del proyecto y se combinan con los que ya tenía.
 */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly auth = inject(AuthService);
  private readonly key = computed(() => `pm-favs-${this.auth.user()?.id ?? 'invitado'}`);
  readonly ids = signal<string[]>([]);
  readonly count = computed(() => this.ids().length);

  constructor() {
    // Al cambiar de usuario se cargan sus favoritos
    effect(() => {
      const key = this.key();
      const user = this.auth.user();
      untracked(() => {
        this.ids.set(readJson<string[]>(key, []));
        if (user) void this.mergeFromServer(user.id);
      });
    });
  }

  has(id: string): boolean {
    return this.ids().includes(id);
  }

  toggle(track: Track): boolean {
    const adding = !this.has(track.id);
    this.ids.update((ids) => (adding ? [...ids, track.id] : ids.filter((x) => x !== track.id)));
    writeJson(this.key(), this.ids());
    const user = this.auth.user();
    if (adding && user) void this.sendToServer(user.id, track);
    return adding;
  }

  private async sendToServer(userId: number, track: Track): Promise<void> {
    try {
      await fetch(`${environment.musicApi}/favorite_tracks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          favorite_track: {
            user_id: userId,
            track_id: Number(track.id),
            name: track.name,
            artist: track.artist,
            duration_ms: track.durationMs,
            preview_url: track.previewUrl,
          },
        }),
      });
    } catch {
      // El favorito queda guardado en el navegador aunque falle el servidor
    }
  }

  private async mergeFromServer(userId: number): Promise<void> {
    try {
      const res = await fetch(`${environment.musicApi}/user_favorites/${userId}`);
      if (!res.ok) return;
      const server = (await res.json()) as ServerFavorite[];
      const merged = [...new Set([...this.ids(), ...server.map((f) => String(f.track_id))])];
      this.ids.set(merged);
      writeJson(this.key(), merged);
    } catch {
      // Sin conexión: se usan los favoritos locales
    }
  }
}
