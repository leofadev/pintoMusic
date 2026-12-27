import { Injectable, computed, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { readJson, writeJson } from '../core/storage';
import { codeChallenge, randomString } from './pkce';

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const TOKEN_KEY = 'pm-spotify-token';
const PENDING_KEY = 'pm-spotify-pending';

// Permisos que pide la app: reproducir en el navegador, leer tus playlists y tus "Me gusta"
export const SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-library-read',
];

interface StoredToken {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  error?: string;
  error_description?: string;
}

interface Pending {
  verifier: string;
  state: string;
}

@Injectable({ providedIn: 'root' })
export class SpotifyAuthService {
  readonly configured = Boolean(environment.spotifyClientId);
  private readonly token = signal<StoredToken | null>(readJson<StoredToken | null>(TOKEN_KEY, null));
  readonly connected = computed(() => this.token() !== null);
  readonly error = signal<string | null>(null);
  private refreshing?: Promise<string>;

  /** Debe coincidir exactamente con una "Redirect URI" registrada en el dashboard de Spotify */
  get redirectUri(): string {
    return `${window.location.origin}${window.location.pathname}`;
  }

  async login(): Promise<void> {
    const pending: Pending = { verifier: randomString(64), state: randomString(16) };
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
    const params = new URLSearchParams({
      client_id: environment.spotifyClientId,
      response_type: 'code',
      redirect_uri: this.redirectUri,
      scope: SCOPES.join(' '),
      code_challenge_method: 'S256',
      code_challenge: await codeChallenge(pending.verifier),
      state: pending.state,
    });
    window.location.assign(`${AUTHORIZE_URL}?${params}`);
  }

  /** Al volver de Spotify (?code=...&state=...), cambia el código por un token y limpia la URL */
  async handleRedirect(): Promise<boolean> {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const error = params.get('error');
    if (!code && !error) return false;

    const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null') as Pending | null;
    sessionStorage.removeItem(PENDING_KEY);
    window.history.replaceState(null, '', `${window.location.pathname}#/app/spotify`);

    if (error) {
      this.error.set(error === 'access_denied' ? 'Cancelaste la conexión con Spotify.' : `Spotify respondió: ${error}`);
      return true;
    }
    if (!pending || params.get('state') !== pending.state) {
      this.error.set('La respuesta de Spotify no es válida. Intenta conectar de nuevo.');
      return true;
    }
    try {
      await this.requestToken({
        grant_type: 'authorization_code',
        code: code!,
        redirect_uri: this.redirectUri,
        code_verifier: pending.verifier,
      });
      this.error.set(null);
    } catch (e) {
      this.error.set(`No se pudo conectar con Spotify: ${(e as Error).message}`);
    }
    return true;
  }

  /** Token válido; lo renueva si está por vencer (duran 1 hora) */
  async getAccessToken(forceRefresh = false): Promise<string> {
    const token = this.token();
    if (!token) throw new Error('No has conectado tu cuenta de Spotify');
    if (!forceRefresh && Date.now() < token.expiresAt - 60_000) return token.accessToken;
    this.refreshing ??= this.requestToken({ grant_type: 'refresh_token', refresh_token: token.refreshToken })
      .catch((e) => {
        this.logout();
        this.error.set('Tu sesión de Spotify expiró. Vuelve a conectar.');
        throw e;
      })
      .finally(() => (this.refreshing = undefined));
    return this.refreshing;
  }

  logout(): void {
    this.token.set(null);
    writeJson(TOKEN_KEY, null);
  }

  private async requestToken(body: Record<string, string>): Promise<string> {
    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: environment.spotifyClientId, ...body }),
    });
    const data = (await res.json()) as TokenResponse;
    if (!res.ok) throw new Error(data.error_description || data.error || `Error ${res.status}`);
    const token: StoredToken = {
      accessToken: data.access_token,
      // En la renovación Spotify puede no enviar uno nuevo: se conserva el anterior
      refreshToken: data.refresh_token ?? this.token()?.refreshToken ?? '',
      expiresAt: Date.now() + data.expires_in * 1000,
    };
    this.token.set(token);
    writeJson(TOKEN_KEY, token);
    return token.accessToken;
  }
}
