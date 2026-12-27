import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ImagesService } from '../core/images.service';
import { PlaylistsService, spotifyCoverKey } from '../core/playlists.service';
import { SpotifyApiService, SpotifyPlaylist, SpotifyProfile, pickImage } from './spotify-api.service';
import { SpotifyAuthService } from './spotify-auth.service';
import { SpotifySdkService } from './spotify-sdk.service';

export interface PlaylistView extends SpotifyPlaylist {
  description: string;
  image?: string;
  customized: boolean;
}

/** Perfil y playlists de Spotify, cargados una vez y compartidos por toda la app */
@Injectable({ providedIn: 'root' })
export class SpotifyLibraryService {
  private readonly auth = inject(SpotifyAuthService);
  private readonly api = inject(SpotifyApiService);
  private readonly sdk = inject(SpotifySdkService);
  readonly profile = signal<SpotifyProfile | null>(null);
  readonly playlists = signal<SpotifyPlaylist[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private loaded = false;
  private readonly custom = inject(PlaylistsService);
  private readonly images = inject(ImagesService);

  /** Playlists con tus cambios de nombre, descripción y portada aplicados */
  readonly view = computed(() => this.playlists().map((p) => this.apply(p)));

  apply(p: SpotifyPlaylist): PlaylistView {
    const o = this.custom.overrides()[p.id] ?? {};
    return {
      ...p,
      name: o.name?.trim() || p.name,
      description: o.description ?? p.description ?? '',
      image: this.images.get(spotifyCoverKey(p.id)) ?? pickImage(p.images),
      customized: !!o.name || o.description !== undefined || !!o.genre || !!this.images.get(spotifyCoverKey(p.id)),
    };
  }

  constructor() {
    effect(() => {
      if (this.auth.connected()) untracked(() => void this.load());
      else untracked(() => this.reset());
    });
  }

  async load(force = false): Promise<void> {
    if ((this.loaded && !force) || this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const [profile, playlists] = await Promise.all([this.api.me(), this.api.playlists()]);
      this.profile.set(profile);
      this.playlists.set(playlists);
      this.loaded = true;
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  disconnect(): void {
    this.sdk.disconnect();
    this.auth.logout();
  }

  private reset(): void {
    this.loaded = false;
    this.profile.set(null);
    this.playlists.set([]);
  }
}
