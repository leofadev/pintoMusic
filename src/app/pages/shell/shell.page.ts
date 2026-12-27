import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppearanceService } from '../../core/appearance.service';
import { ContentService } from '../../core/content.service';
import { FavoritesService } from '../../core/favorites.service';
import { ImagesService } from '../../core/images.service';
import { PlaylistsService } from '../../core/playlists.service';
import { ProfileService } from '../../core/profile.service';
import { AddToListDialogComponent } from '../../shared/add-to-list-dialog.component';
import { CoverComponent } from '../../shared/cover.component';
import { PlayerBarComponent } from '../../shared/player-bar.component';
import { SpotifyLogoComponent } from '../../shared/spotify-logo.component';
import { ToastsComponent } from '../../shared/toasts.component';
import { SpotifyAuthService } from '../../spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../spotify/spotify-library.service';

/** Estructura principal: barra lateral (escritorio), contenido, reproductor y navegación inferior (móvil) */
@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CoverComponent, PlayerBarComponent, SpotifyLogoComponent, ToastsComponent, AddToListDialogComponent],
  templateUrl: './shell.page.html',
  styleUrl: './shell.page.scss',
})
export class ShellPage {
  readonly favorites = inject(FavoritesService);
  readonly spotifyAuth = inject(SpotifyAuthService);
  readonly library = inject(SpotifyLibraryService);
  readonly playlists = inject(PlaylistsService);
  readonly images = inject(ImagesService);
  readonly profile = inject(ProfileService);
  readonly content = inject(ContentService);
  readonly appearance = inject(AppearanceService);
  private readonly router = inject(Router);

  readonly nav = computed(() => [
    { path: 'inicio', label: 'Inicio', icon: 'home' },
    { path: 'buscar', label: 'Buscar', icon: 'search' },
    { path: 'biblioteca', label: 'Tu biblioteca', icon: 'library' },
    ...(this.content.showCatalog() ? [{ path: 'favoritos', label: 'Favoritos', icon: 'heart' }] : []),
  ]);

  createList(): void {
    const list = this.playlists.create();
    void this.router.navigate(['/app/lista', list.id], { queryParams: { editar: 1 } });
  }
}
