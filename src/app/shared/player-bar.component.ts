import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FavoritesService } from '../core/favorites.service';
import { PlayerService, formatTime } from '../core/player.service';
import { ToastService } from '../core/toast.service';
import { CoverComponent } from './cover.component';
import { SpotifyLogoComponent } from './spotify-logo.component';

@Component({
  selector: 'app-player-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CoverComponent, SpotifyLogoComponent],
  template: `
    @let track = player.current();
    <div class="bar" [class.idle]="!track" [class.expanded]="expanded() && !!track">
      @if (expanded() && track) {
        <button type="button" class="icon collapse" (click)="expanded.set(false)" aria-label="Cerrar reproductor"><ion-icon name="chevron-back" /></button>
      }
      <div class="now" (click)="expand()">
        @if (track) {
          <app-cover class="cover" [src]="track.image" [name]="track.album ?? track.name" />
          <div class="meta">
            <span class="name">{{ track.name }}</span>
            <span class="artist">{{ track.artist }}</span>
          </div>
          @if (track.source === 'catalog') {
            <button type="button" class="icon fav" [class.on]="favorites.has(track.id)" (click)="toggleFavorite(); $event.stopPropagation()"
              [attr.aria-label]="favorites.has(track.id) ? 'Quitar de favoritos' : 'Agregar a favoritos'"
              [attr.aria-pressed]="favorites.has(track.id)">
              <ion-icon [name]="favorites.has(track.id) ? 'heart' : 'heart-outline'" />
            </button>
          }
        } @else {
          <span class="hint"><ion-icon name="musical-notes" /> Elige una canción para empezar</span>
        }
      </div>

      <div class="center">
        <div class="controls">
          <button type="button" class="icon" (click)="player.previous()" [disabled]="!track" aria-label="Anterior">
            <ion-icon name="play-skip-back" />
          </button>
          <button type="button" class="main" (click)="player.toggle()" [disabled]="!track"
            [attr.aria-label]="player.playing() ? 'Pausar' : 'Reproducir'" [class.loading]="player.loading()">
            <ion-icon [name]="player.playing() ? 'pause' : 'play'" />
          </button>
          <button type="button" class="icon" (click)="player.next()" [disabled]="!track" aria-label="Siguiente">
            <ion-icon name="play-skip-forward" />
          </button>
        </div>
        <div class="progress">
          <span class="time">{{ format(displayPosition()) }}</span>
          <input type="range" min="0" [max]="player.duration() || 1" step="0.1" [value]="displayPosition()"
            [style.--fill]="fill()" [disabled]="!track" aria-label="Posición de la canción"
            (input)="scrub($event)" (change)="commit($event)" />
          <span class="time">{{ format(player.duration()) }}</span>
        </div>
      </div>

      <div class="extra">
        @if (player.mode() === 'spotify') {
          <span class="source" title="Reproduciendo desde Spotify"><app-spotify-logo class="logo" /> Spotify</span>
        } @else if (track) {
          <span class="source" title="Muestra de 30 segundos">Muestra 30 s</span>
        }
        <button type="button" class="icon" (click)="toggleMute()" [attr.aria-label]="player.volume() ? 'Silenciar' : 'Activar sonido'">
          <ion-icon [name]="player.volume() ? 'volume-high' : 'volume-mute'" />
        </button>
        <input type="range" class="volume" min="0" max="1" step="0.01" [value]="player.volume()"
          [style.--fill]="player.volume() * 100 + '%'" aria-label="Volumen" (input)="setVolume($event)" />
      </div>
    </div>
  `,
  styleUrl: './player-bar.component.scss',
})
export class PlayerBarComponent {
  readonly player = inject(PlayerService);
  readonly favorites = inject(FavoritesService);
  private readonly toast = inject(ToastService);
  readonly format = formatTime;
  private readonly scrubbing = signal<number | null>(null);
  private lastVolume = 0.8;
  /** Reproductor a pantalla completa (solo móvil) */
  readonly expanded = signal(false);

  readonly displayPosition = computed(() => this.scrubbing() ?? this.player.position());
  readonly fill = computed(() => `${(this.displayPosition() / (this.player.duration() || 1)) * 100}%`);

  constructor() {
    // Muestra los errores del reproductor como aviso
    effect(() => {
      const message = this.player.error();
      if (message) this.toast.show(message, 'error', 5000);
    });
  }

  expand(): void {
    if (this.player.current() && window.matchMedia('(max-width: 900px)').matches) this.expanded.set(true);
  }

  scrub(event: Event): void {
    this.scrubbing.set(Number((event.target as HTMLInputElement).value));
  }

  commit(event: Event): void {
    this.player.seek(Number((event.target as HTMLInputElement).value));
    this.scrubbing.set(null);
  }

  setVolume(event: Event): void {
    this.player.setVolume(Number((event.target as HTMLInputElement).value));
  }

  toggleMute(): void {
    const volume = this.player.volume();
    if (volume) this.lastVolume = volume;
    this.player.setVolume(volume ? 0 : this.lastVolume || 0.8);
  }

  toggleFavorite(): void {
    const track = this.player.current();
    if (!track) return;
    const added = this.favorites.toggle(track);
    this.toast.show(added ? 'Agregada a favoritos' : 'Quitada de favoritos');
  }
}
