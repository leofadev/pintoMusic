import { inject, provideAppInitializer, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withHashLocation, withInMemoryScrolling } from '@angular/router';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { registerIcons } from './app/core/icons';
import { SpotifyAuthService } from './app/spotify/spotify-auth.service';

registerIcons();

bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes, withHashLocation(), withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    // Al volver de Spotify (?code=...) cambia el código por el token antes de iniciar el router
    provideAppInitializer(() => inject(SpotifyAuthService).handleRedirect()),
  ],
}).catch((err) => console.error(err));
