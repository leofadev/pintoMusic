import { Injectable, computed, inject } from '@angular/core';
import { pickImage } from '../spotify/spotify-api.service';
import { SpotifyLibraryService } from '../spotify/spotify-library.service';
import { AuthService } from './auth.service';
import { ImagesService } from './images.service';
import { SettingsService } from './settings.service';

export const AVATAR_KEY = 'avatar';

/** Nombre y foto que muestra la app: lo que elegiste en Configuración, si no los de Spotify o tu cuenta */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly settings = inject(SettingsService);
  private readonly images = inject(ImagesService);
  private readonly library = inject(SpotifyLibraryService);
  private readonly auth = inject(AuthService);

  readonly name = computed(
    () => this.settings.settings().profile.name.trim() || this.library.profile()?.display_name || this.auth.user()?.name || '',
  );
  readonly photo = computed(() => this.images.get(AVATAR_KEY) ?? pickImage(this.library.profile()?.images, 120));
  readonly bio = computed(() => this.settings.settings().profile.bio);
}
