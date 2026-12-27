import { Injectable, inject, signal } from '@angular/core';
import { Track } from '../core/models';
import { pickImage } from './spotify-api.service';
import { SpotifyAuthService } from './spotify-auth.service';
import { SdkPlayer, SdkState } from './spotify-sdk.types';

const SDK_URL = 'https://sdk.scdn.co/spotify-player.js';

function loadSdk(): Promise<void> {
  if (window.Spotify) return Promise.resolve();
  return new Promise((resolve, reject) => {
    window.onSpotifyWebPlaybackSDKReady = () => resolve();
    const script = document.createElement('script');
    script.src = SDK_URL;
    script.async = true;
    script.onerror = () => reject(new Error('No se pudo cargar el reproductor de Spotify'));
    document.head.appendChild(script);
  });
}

export function sdkTrackToTrack(state: SdkState): Track | null {
  const t = state.track_window.current_track;
  if (!t) return null;
  return {
    id: t.id ?? t.uri,
    name: t.name,
    artist: t.artists.map((a) => a.name).join(', '),
    album: t.album.name,
    image: pickImage(t.album.images.map((i) => ({ url: i.url })), 64),
    durationMs: t.duration_ms,
    previewUrl: null,
    source: 'spotify',
    uri: t.uri,
    artistIds: t.artists.map((a) => a.uri.split(':').pop() ?? '').filter(Boolean),
  };
}

/** Spotify necesita Widevine (DRM); Brave lo trae apagado y otros navegadores pueden no tenerlo */
export function drmHelp(nav: Navigator & { brave?: unknown } = navigator): string {
  return nav.brave
    ? 'Brave tiene Widevine apagado: actívalo en brave://settings/extensions (o pulsa "Permitir" en el aviso) y reinicia Brave.'
    : 'Este navegador no puede reproducir Spotify (falta Widevine). Prueba con Chrome, Edge o Firefox actualizados.';
}

/** Convierte el navegador en un dispositivo de Spotify (requiere Premium) */
@Injectable({ providedIn: 'root' })
export class SpotifySdkService {
  private readonly auth = inject(SpotifyAuthService);
  private player?: SdkPlayer;
  private starting?: Promise<string>;
  readonly deviceId = signal<string | null>(null);
  readonly state = signal<SdkState | null>(null);
  readonly error = signal<string | null>(null);

  /** Inicia el reproductor (una sola vez) y devuelve el id del dispositivo */
  start(volume = 0.8): Promise<string> {
    this.starting ??= this.create(volume).catch((e) => {
      this.starting = undefined;
      throw e;
    });
    return this.starting;
  }

  private async create(volume: number): Promise<string> {
    await loadSdk();
    const player = new window.Spotify!.Player({
      name: 'Pinto Music',
      volume,
      enableMediaSession: true,
      getOAuthToken: (cb) => {
        this.auth.getAccessToken().then(cb, () => cb(''));
      },
    });
    this.player = player;

    const ready = new Promise<string>((resolve, reject) => {
      player.addListener('ready', ({ device_id }) => {
        this.deviceId.set(device_id);
        resolve(device_id);
      });
      const fail = (msg: string) => (e: { message: string }) => {
        console.warn('Spotify SDK:', e.message);
        this.error.set(msg);
        reject(new Error(msg));
      };
      player.addListener('initialization_error', fail(drmHelp()));
      player.addListener('authentication_error', fail('Spotify rechazó la sesión. Vuelve a conectar tu cuenta.'));
      player.addListener('account_error', fail('La reproducción en el navegador requiere Spotify Premium.'));
    });
    player.addListener('not_ready', () => this.deviceId.set(null));
    player.addListener('playback_error', (e) => this.error.set(`No se pudo reproducir: ${e.message}`));
    player.addListener('autoplay_failed', () =>
      this.error.set('El navegador bloqueó la reproducción automática. Pulsa play para continuar.'),
    );
    player.addListener('player_state_changed', (state) => this.state.set(state));

    const connected = await player.connect();
    if (!connected) throw new Error('No se pudo conectar el reproductor de Spotify');
    return ready;
  }

  /** Debe llamarse dentro de un clic: habilita el audio en navegadores móviles */
  activate(): void {
    void this.player?.activateElement();
  }

  togglePlay = () => this.player?.togglePlay();
  pause = () => this.player?.pause();
  next = () => this.player?.nextTrack();
  previous = () => this.player?.previousTrack();
  seek = (ms: number) => this.player?.seek(ms);
  setVolume = (volume: number) => this.player?.setVolume(volume);

  disconnect(): void {
    this.player?.disconnect();
    this.player = undefined;
    this.starting = undefined;
    this.deviceId.set(null);
    this.state.set(null);
  }
}
