import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CoverComponent } from './cover.component';

/** Tarjeta de álbum, artista o playlist con botón de reproducir al pasar el puntero */
@Component({
  selector: 'app-media-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterLink, CoverComponent],
  template: `
    <a class="card" [routerLink]="link()" [attr.aria-label]="title() + (subtitle() ? ', ' + subtitle() : '')">
      <div class="art">
        <app-cover [src]="image()" [name]="title()" [class.round]="round()" />
        @if (playable()) {
          <button type="button" class="play" aria-label="Reproducir" (click)="onPlay($event)">
            <ion-icon name="play" />
          </button>
        }
      </div>
      <span class="title">{{ title() }}</span>
      @if (subtitle()) {
        <span class="subtitle">{{ subtitle() }}</span>
      }
    </a>
  `,
  styles: `
    .card { display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: 14px; color: inherit; text-decoration: none; transition: background 0.25s; min-width: 0; }
    .card:hover, .card:focus-visible { background: var(--surface-2); }
    .art { position: relative; margin-bottom: 6px; box-shadow: 0 10px 24px -12px rgb(0 0 0 / 0.6); border-radius: 10px; }
    :host-context(.round) .art, .art:has(.round) { border-radius: 50%; }
    .title { font-weight: 700; font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .subtitle { color: var(--muted); font-size: 0.82rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .play {
      position: absolute; right: 8px; bottom: 8px; width: 46px; height: 46px; border: 0; border-radius: 50%;
      display: grid; place-items: center; background: var(--accent); color: var(--on-accent); font-size: 1.3rem; cursor: pointer;
      box-shadow: 0 8px 18px -6px rgb(0 0 0 / 0.6); opacity: 0; transform: translateY(8px); transition: opacity 0.25s, transform 0.25s;
    }
    .card:hover .play, .card:focus-within .play { opacity: 1; transform: none; }
    @media (hover: none) { .play { opacity: 1; transform: none; width: 38px; height: 38px; font-size: 1.05rem; } }
  `,
})
export class MediaCardComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly image = input<string>();
  readonly link = input.required<string | unknown[]>();
  readonly round = input(false);
  readonly playable = input(false);
  readonly play = output<void>();

  onPlay(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.play.emit();
  }
}
