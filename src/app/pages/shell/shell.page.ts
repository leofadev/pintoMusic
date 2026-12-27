import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FavoritesService } from '../../core/favorites.service';
import { SpotifyAuthService } from '../../spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../spotify/spotify-library.service';
import { CoverComponent } from '../../shared/cover.component';
import { PlayerBarComponent } from '../../shared/player-bar.component';
import { SettingsPanelComponent } from '../../shared/settings-panel.component';
import { SpotifyLogoComponent } from '../../shared/spotify-logo.component';
import { ToastsComponent } from '../../shared/toasts.component';
import { pickImage } from '../../spotify/spotify-api.service';

/** Estructura principal: barra lateral (escritorio), contenido, reproductor y navegación inferior (móvil) */
@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CoverComponent, PlayerBarComponent, SettingsPanelComponent, SpotifyLogoComponent, ToastsComponent],
  templateUrl: './shell.page.html',
  styleUrl: './shell.page.scss',
})
export class ShellPage {
  readonly favorites = inject(FavoritesService);
  readonly spotifyAuth = inject(SpotifyAuthService);
  readonly library = inject(SpotifyLibraryService);
  readonly pickImage = pickImage;

  readonly nav = [
    { path: 'inicio', label: 'Inicio', icon: 'home' },
    { path: 'buscar', label: 'Buscar', icon: 'search' },
    { path: 'favoritos', label: 'Favoritos', icon: 'heart' },
  ];
}
