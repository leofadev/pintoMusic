import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { readJson } from './core/storage';
import { WELCOME_KEY } from './pages/welcome/welcome.page';

/** La presentación solo se muestra la primera vez */
const firstVisit = () => !readJson(WELCOME_KEY, false) || inject(Router).parseUrl('/app/inicio');

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'bienvenida' },
  { path: 'bienvenida', canActivate: [firstVisit], title: 'Pinto Music', loadComponent: () => import('./pages/welcome/welcome.page').then((m) => m.WelcomePage) },
  { path: 'login', title: 'Iniciar sesión · Pinto Music', loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage) },
  { path: 'registro', title: 'Crear cuenta · Pinto Music', loadComponent: () => import('./pages/register/register.page').then((m) => m.RegisterPage) },
  {
    path: 'app',
    loadComponent: () => import('./pages/shell/shell.page').then((m) => m.ShellPage),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      { path: 'inicio', title: 'Inicio · Pinto Music', loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage) },
      { path: 'buscar', title: 'Buscar · Pinto Music', loadComponent: () => import('./pages/search/search.page').then((m) => m.SearchPage) },
      { path: 'favoritos', title: 'Favoritos · Pinto Music', loadComponent: () => import('./pages/favorites/favorites.page').then((m) => m.FavoritesPage) },
      { path: 'album/:id', title: 'Álbum · Pinto Music', loadComponent: () => import('./pages/album/album.page').then((m) => m.AlbumPage) },
      { path: 'artista/:id', title: 'Artista · Pinto Music', loadComponent: () => import('./pages/artist/artist.page').then((m) => m.ArtistPage) },
      { path: 'spotify', title: 'Mi Spotify · Pinto Music', loadComponent: () => import('./pages/spotify/spotify.page').then((m) => m.SpotifyPage) },
      {
        path: 'spotify/me-gusta',
        title: 'Me gusta · Pinto Music',
        data: { liked: true },
        loadComponent: () => import('./pages/spotify/spotify-playlist.page').then((m) => m.SpotifyPlaylistPage),
      },
      {
        path: 'spotify/playlist/:id',
        title: 'Playlist · Pinto Music',
        loadComponent: () => import('./pages/spotify/spotify-playlist.page').then((m) => m.SpotifyPlaylistPage),
      },
      { path: 'biblioteca', title: 'Tu biblioteca · Pinto Music', loadComponent: () => import('./pages/library/library.page').then((m) => m.LibraryPage) },
      { path: 'lista/:id', title: 'Tu lista · Pinto Music', loadComponent: () => import('./pages/list/list.page').then((m) => m.ListPage) },
      { path: 'configuracion', title: 'Configuración · Pinto Music', loadComponent: () => import('./pages/settings/settings.page').then((m) => m.SettingsPage) },
      { path: 'ajustes', redirectTo: 'configuracion' },
    ],
  },
  // Rutas antiguas, por si alguien guardó el enlace
  { path: 'intro', redirectTo: 'bienvenida' },
  { path: 'register', redirectTo: 'registro' },
  { path: 'menu/home', redirectTo: 'app/inicio' },
  { path: '**', redirectTo: 'app/inicio' },
];
