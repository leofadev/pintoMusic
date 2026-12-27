import { ChangeDetectionStrategy, Component, inject, input, resource } from '@angular/core';
import { ListGenreService } from '../core/list-genre.service';
import { Track } from '../core/models';
import { PlayContext } from '../core/player.service';
import { SettingsService } from '../core/settings.service';

/** Muestra qué estilo usará una lista al reproducirla */
@Component({
  selector: 'app-list-style-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (enabled()) {
      @if (style.value(); as r) {
        @if (r.family) {
          <span class="badge" [style.--c]="accentOf(r.family)">
            <i></i> Estilo {{ r.family.label }} · {{ r.source === 'manual' ? 'elegido por ti' : 'automático' }}
          </span>
        } @else {
          <span class="badge muted">{{ r.source === 'none' ? 'Sin estilo' : 'Estilo: no se detectó el género (elígelo en Editar)' }}</span>
        }
      }
    }
  `,
  styles: `
    .badge { display: inline-flex; align-items: center; gap: 8px; padding: 4px 12px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface-2); font-size: 0.8rem; font-weight: 600; width: fit-content; }
    .badge i { width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
    .muted { color: var(--muted); }
  `,
})
export class ListStyleBadgeComponent {
  readonly settings = inject(SettingsService);
  private readonly listGenre = inject(ListGenreService);
  readonly context = input.required<PlayContext>();
  readonly tracks = input<Track[]>([]);
  /** Cambia cuando se edita la lista, para recalcular */
  readonly version = input<unknown>();

  accentOf(family: { id: string; accent: string }): string {
    const styles: Partial<Record<string, { accent: string }>> = this.settings.settings().genres.styles;
    return styles[family.id]?.accent ?? family.accent;
  }

  readonly enabled = () => this.settings.settings().genres.enabled && this.settings.settings().genres.mode === 'list';

  readonly style = resource({
    params: () => ({ context: this.context(), tracks: this.tracks(), version: this.version() }),
    loader: ({ params }) => this.listGenre.resolve(params.context, params.tracks.length ? params.tracks : undefined),
  });
}
