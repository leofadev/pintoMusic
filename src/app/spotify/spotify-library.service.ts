import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { SpotifyApiService, SpotifyPlaylist, SpotifyProfile } from './spotify-api.service';
import { SpotifyAuthService } from './spotify-auth.service';
import { SpotifySdkService } from './spotify-sdk.service';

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
