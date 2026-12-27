import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { writeJson } from '../../core/storage';
import { SpotifyLogoComponent } from '../../shared/spotify-logo.component';

export const WELCOME_KEY = 'pm-welcome-seen';

/** Presentación de una sola pantalla: se muestra la primera vez y el botón principal siempre está visible */
@Component({
  selector: 'app-welcome',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterLink, SpotifyLogoComponent],
  template: `
    <main class="welcome">
      <div class="covers" aria-hidden="true">
        @for (c of covers; track c) {
          <img [src]="'assets/images/' + c" alt="" loading="lazy" decoding="async" />
        }
      </div>
      <section class="panel">
        <span class="logo"><ion-icon name="musical-notes" /></span>
        <h1>Pinto <span>Music</span></h1>
        <p class="lead">Tu música, a tu estilo.</p>
        <ul class="features">
          <li><ion-icon name="play" /> Escucha el catálogo sin crear cuenta</li>
          <li><app-spotify-logo class="sp" /> Conecta tu Spotify y reproduce tus playlists completas</li>
          <li><ion-icon name="color-palette" /> Elige tema y color de acento</li>
        </ul>
        <button type="button" class="btn big" (click)="start()">Empezar a escuchar <ion-icon name="arrow-forward" /></button>
        <a class="link" routerLink="/login" (click)="markSeen()">Ya tengo cuenta · Iniciar sesión</a>
      </section>
    </main>
  `,
  styleUrl: './welcome.page.scss',
})
export class WelcomePage {
  private readonly router = inject(Router);
  readonly covers = ['MOOD.webp', 'OCTAVO.webp', 'ZOMBIE.webp', 'LIT_KILLAH.webp', 'SAN_HALLOWEEN.webp', 'CAOS.webp'];

  markSeen(): void {
    writeJson(WELCOME_KEY, true);
  }

  start(): void {
    this.markSeen();
    void this.router.navigateByUrl('/app/inicio');
  }
}
