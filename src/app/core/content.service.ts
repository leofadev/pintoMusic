import { Injectable, computed, inject } from '@angular/core';
import { SpotifyAuthService } from '../spotify/spotify-auth.service';
import { SettingsService } from './settings.service';

/** Decide qué contenido se muestra: con Spotify conectado, solo lo de tu cuenta (salvo que pidas ver el catálogo) */
@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly spotify = inject(SpotifyAuthService);
  private readonly settings = inject(SettingsService);

  readonly spotifyConnected = this.spotify.connected;
  readonly showCatalog = computed(() => !this.spotify.connected() || this.settings.settings().catalog.showWithSpotify);
}
