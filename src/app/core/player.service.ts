import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { SpotifyApiService } from '../spotify/spotify-api.service';
import { SpotifySdkService, sdkTrackToTrack } from '../spotify/spotify-sdk.service';
import { Track } from './models';
import { readJson, writeJson } from './storage';

export type PlayerMode = 'catalog' | 'spotify';

/** Lista desde la que se está reproduciendo (para aplicar su estilo) */
export interface PlayContext {
  type: 'local' | 'spotify';
  id: string;
}

const VOLUME_KEY = 'pm-volume';
// La API de Spotify acepta una lista acotada de canciones por solicitud
const MAX_SPOTIFY_URIS = 100;

export const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

/**
 * Reproductor único de la app. Reproduce las muestras del catálogo con <audio> y, si conectas
 * Spotify, canciones completas con el Web Playback SDK. La interfaz usa siempre esta API.
 */
@Injectable({ providedIn: 'root' })
export class PlayerService {
  private readonly sdk = inject(SpotifySdkService);
  private readonly spotifyApi = inject(SpotifyApiService);
  private readonly audio = new Audio();

  readonly mode = signal<PlayerMode | null>(null);
  readonly queue = signal<Track[]>([]);
  readonly index = signal(-1);
  readonly volume = signal<number>(readJson(VOLUME_KEY, 0.8));
  readonly position = signal(0);
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);
  readonly context = signal<PlayContext | null>(null);
  private readonly audioPlaying = signal(false);
  private readonly audioDuration = signal(0);
  private sdkStateAt = 0;

  readonly current = computed<Track | null>(() => {
    if (this.mode() === 'spotify') {
      const state = this.sdk.state();
      const playing = state ? sdkTrackToTrack(state) : null;
      if (!playing) return null;
      // Completa con los datos de la lista (ids de artista y álbum) si la canción viene de ella
      const known = this.queue().find((t) => t.uri === playing.uri);
      return known ? { ...known, ...playing, artistIds: playing.artistIds?.length ? playing.artistIds : known.artistIds } : playing;
    }
    return this.queue()[this.index()] ?? null;
  });

  readonly playing = computed(() =>
    this.mode() === 'spotify' ? !!this.sdk.state() && !this.sdk.state()!.paused : this.audioPlaying(),
  );

  readonly duration = computed(() =>
    this.mode() === 'spotify' ? (this.sdk.state()?.duration ?? 0) / 1000 : this.audioDuration(),
  );

  readonly progress = computed(() => (this.duration() ? this.position() / this.duration() : 0));

  constructor() {
    this.audio.preload = 'auto';
    this.audio.volume = this.volume();
    this.audio.addEventListener('play', () => this.audioPlaying.set(true));
    this.audio.addEventListener('pause', () => this.audioPlaying.set(false));
    this.audio.addEventListener('loadedmetadata', () => this.audioDuration.set(this.audio.duration || 0));
    this.audio.addEventListener('timeupdate', () => this.mode() === 'catalog' && this.position.set(this.audio.currentTime));
    this.audio.addEventListener('waiting', () => this.loading.set(true));
    this.audio.addEventListener('playing', () => this.loading.set(false));
    this.audio.addEventListener('ended', () => this.next());
    this.audio.addEventListener('error', () => {
      if (this.mode() !== 'catalog' || !this.audio.src) return;
      this.loading.set(false);
      this.error.set('No se pudo cargar el audio de esta canción.');
    });

    // Errores del reproductor de Spotify hacia la interfaz
    effect(() => {
      const message = this.sdk.error();
      if (message) this.error.set(message);
    });

    // Posición de Spotify: el SDK avisa en cada cambio; entre avisos se calcula con el reloj
    effect(() => {
      const state = this.sdk.state();
      this.sdkStateAt = performance.now();
      if (this.mode() === 'spotify' && state) this.position.set(state.position / 1000);
    });
    setInterval(() => {
      const state = this.sdk.state();
      if (this.mode() !== 'spotify' || !state || state.paused) return;
      const elapsed = performance.now() - this.sdkStateAt;
      this.position.set(Math.min(state.duration, state.position + elapsed) / 1000);
    }, 250);

    this.setupMediaSession();
  }

  /** Reproduce una lista del catálogo empezando en `start` */
  playQueue(tracks: Track[], start = 0): void {
    const track = tracks[start];
    if (!track) return;
    if (!track.previewUrl) {
      this.error.set(`"${track.name}" no tiene audio de muestra disponible.`);
      return;
    }
    if (this.mode() === 'spotify') void this.sdk.pause();
    this.mode.set('catalog');
    this.context.set(null);
    this.queue.set(tracks);
    this.load(start);
  }

  /**
   * Reproduce en Spotify: con `contextUri` (playlist) respeta su orden y su cola;
   * sin él, reproduce la lista de canciones dada (p. ej. tus "Me gusta" o una búsqueda).
   */
  async playSpotify(tracks: Track[], start: number, contextUri?: string): Promise<void> {
    this.sdk.activate(); // Dentro del clic: desbloquea el audio en móviles
    this.audio.pause();
    this.loading.set(true);
    this.error.set(null);
    try {
      const deviceId = await this.sdk.start(this.volume());
      this.mode.set('spotify');
      this.queue.set(tracks);
      const playlistId = contextUri?.match(/^spotify:playlist:(.+)$/)?.[1];
      this.context.set(playlistId ? { type: 'spotify', id: playlistId } : null);
      this.index.set(start);
      const body = contextUri
        ? { context_uri: contextUri, offset: { position: start } }
        : { uris: tracks.slice(start, start + MAX_SPOTIFY_URIS).map((t) => t.uri!).filter(Boolean) };
      await this.spotifyApi.play(deviceId, body);
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  /** Lista con canciones del catálogo y de Spotify: reproduce las del mismo origen que la elegida */
  async playMixed(tracks: Track[], start: number, listId?: string): Promise<void> {
    const chosen = tracks[start];
    if (!chosen) return;
    const same = tracks.filter((t) => t.source === chosen.source);
    const index = same.indexOf(chosen);
    if (chosen.source === 'spotify') await this.playSpotify(same, index);
    else this.playQueue(same, index);
    if (listId) this.context.set({ type: 'local', id: listId });
  }

  isCurrent(track: Track): boolean {
    const current = this.current();
    return !!current && (current.source === 'spotify' ? current.uri === track.uri : current.id === track.id);
  }

  toggle(): void {
    if (this.mode() === 'spotify') {
      this.sdk.activate();
      void this.sdk.togglePlay();
    } else if (this.audio.src) {
      if (this.audio.paused) void this.audio.play().catch(() => this.error.set('El navegador bloqueó la reproducción.'));
      else this.audio.pause();
    }
  }

  next(): void {
    if (this.mode() === 'spotify') {
      void this.sdk.next();
      return;
    }
    const nextIndex = this.findPlayable(this.index() + 1, 1);
    if (nextIndex === -1) {
      this.audio.pause();
      this.audio.currentTime = 0;
    } else {
      this.load(nextIndex);
    }
  }

  previous(): void {
    if (this.mode() === 'spotify') {
      void this.sdk.previous();
      return;
    }
    // Como en cualquier reproductor: si ya avanzó, vuelve al inicio de la canción
    if (this.audio.currentTime > 3) {
      this.seek(0);
      return;
    }
    const prevIndex = this.findPlayable(this.index() - 1, -1);
    if (prevIndex !== -1) this.load(prevIndex);
    else this.seek(0);
  }

  seek(seconds: number): void {
    this.position.set(seconds);
    if (this.mode() === 'spotify') void this.sdk.seek(Math.round(seconds * 1000));
    else if (this.audio.src) this.audio.currentTime = seconds;
  }

  setVolume(volume: number): void {
    const v = Math.min(1, Math.max(0, volume));
    this.volume.set(v);
    this.audio.volume = v;
    void this.sdk.setVolume(v);
    writeJson(VOLUME_KEY, v);
  }

  private findPlayable(from: number, step: 1 | -1): number {
    const queue = this.queue();
    for (let i = from; i >= 0 && i < queue.length; i += step) {
      if (queue[i].previewUrl) return i;
    }
    return -1;
  }

  private load(index: number): void {
    const track = this.queue()[index];
    this.index.set(index);
    this.error.set(null);
    this.position.set(0);
    this.audioDuration.set(track.durationMs / 1000);
    this.audio.src = track.previewUrl!;
    void this.audio.play().catch(() => this.error.set('Pulsa play para empezar a escuchar.'));
    this.updateMediaSession(track);
  }

  // Controles del sistema (pantalla de bloqueo, teclas multimedia) para las muestras del catálogo
  private setupMediaSession(): void {
    if (!('mediaSession' in navigator)) return;
    const handlers: [MediaSessionAction, () => void][] = [
      ['play', () => this.toggle()],
      ['pause', () => this.toggle()],
      ['nexttrack', () => this.next()],
      ['previoustrack', () => this.previous()],
    ];
    for (const [action, handler] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, () => this.mode() === 'catalog' && handler());
      } catch {
        // Acción no soportada por el navegador
      }
    }
  }

  private updateMediaSession(track: Track): void {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.name,
      artist: track.artist,
      album: track.album ?? '',
      artwork: track.image ? [{ src: track.image, sizes: '300x300' }] : [],
    });
  }
}
