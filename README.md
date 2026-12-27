# Pinto Music

Reproductor de música web hecho con **Angular 20** (componentes standalone, signals, sin zone.js), personalizable y conectado a **Spotify**.

**Demo:** https://leofadev.github.io/pintoMusic/

## Funciones

- **Sin cuenta:** explora álbumes, artistas y canciones del catálogo y escucha sus muestras de 30 s.
- **Reproductor completo:** play/pausa, anterior/siguiente, barra de progreso arrastrable, volumen, cola, controles del sistema (Media Session) y vista a pantalla completa en móvil.
- **Búsqueda** de canciones, artistas, álbumes y géneros (y en todo Spotify si lo conectas).
- **Favoritos** guardados en el navegador; con cuenta de Pinto Music se sincronizan con el servidor.
- **Mi Spotify:** inicia sesión con tu cuenta Premium y reproduce tus playlists y tus "Me gusta" completos dentro de la app (Web Playback SDK).
- **Configuración completa:** perfil (nombre, frase y foto), tema claro u oscuro, color de acento (o uno propio), fondo con degradado o imagen (desenfoque y oscurecido), 7 tipografías, tamaño del texto y de las portadas, saludo y secciones de Inicio con su orden.
- **Listas propias:** crea listas con canciones de Spotify y del catálogo; cambia nombre, descripción y portada, ordena o quita canciones.
- **Tus playlists de Spotify, a tu manera:** cambia su nombre, descripción o portada dentro de la app (tu Spotify no se modifica).
- **Estilo según el género:** el color y el fondo cambian según el género de lo que suena (11 familias, cada una editable con sus colores o una imagen).
- **Solo tu música:** con Spotify conectado, Inicio y Buscar muestran solo tu cuenta (el catálogo de ejemplo se puede volver a mostrar).

La personalización se guarda en el navegador (localStorage e IndexedDB para las imágenes).

## Conectar Spotify

1. Crea una app en [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) y marca **Web API** y **Web Playback SDK**.
2. Agrega estas Redirect URIs (deben coincidir exactamente):
   - `https://leofadev.github.io/pintoMusic/`
   - `http://127.0.0.1:4200/` (desarrollo local; Spotify no acepta `localhost`)
3. Copia el **Client ID** en `spotifyClientId` de `src/environments/environment.ts` y `environment.prod.ts`.

Se usa el flujo **Authorization Code con PKCE**: no hace falta (ni se debe usar) el Client Secret, por eso funciona en un sitio estático. Las apps nuevas de Spotify están en modo de desarrollo: solo el dueño y hasta 5 usuarios agregados en *User Management* pueden usarla, y la reproducción requiere Premium.

## Desarrollo

```bash
npm install
npm start          # http://127.0.0.1:4200
npm run test:ci    # pruebas unitarias en Chrome headless
npm run build:pages
```

## Estructura

```
src/app/
  core/      catálogo, reproductor, favoritos, cuenta, configuración, listas, imágenes, estilo por género
  spotify/   PKCE, API Web, Web Playback SDK, biblioteca
  shared/    portada con respaldo, lista de canciones, barra del reproductor…
  pages/     bienvenida, inicio, buscar, biblioteca, lista, álbum, artista, favoritos, Spotify, configuración, login, registro
```

El catálogo viene de la API `music.fly.dev`. Se usan rutas con hash (`#/app/inicio`) para que funcione en GitHub Pages.
