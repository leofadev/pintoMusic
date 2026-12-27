import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';

/** Portada con respaldo: si la imagen externa falla o no existe, muestra un degradado con iniciales */
@Component({
  selector: 'app-cover',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (src() && !failed()) {
      <img [src]="src()" [alt]="alt()" loading="lazy" decoding="async" (error)="failed.set(true)" />
    } @else {
      <span class="fallback" [style.--hue]="hue()" aria-hidden="true">{{ initials() }}</span>
    }
  `,
  styles: `
    :host { display: block; aspect-ratio: 1; container-type: inline-size; overflow: hidden; border-radius: var(--cover-radius, 10px); background: var(--surface-2); }
    :host(.round) { border-radius: 50%; }
    img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .fallback {
      display: grid; place-items: center; width: 100%; height: 100%;
      background: linear-gradient(135deg, hsl(var(--hue) 60% 38%), hsl(calc(var(--hue) + 40) 70% 22%));
      color: #fff; font-weight: 800; font-size: 32cqw; letter-spacing: 0.02em;
    }
  `,
})
export class CoverComponent {
  readonly src = input<string | undefined>();
  readonly alt = input('');
  /** Texto para las iniciales y el color del respaldo */
  readonly name = input('');
  /** Se reinicia al cambiar la imagen (p. ej. al subir una portada nueva) */
  readonly failed = linkedSignal({ source: this.src, computation: () => false });

  readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('') || '♪',
  );

  readonly hue = computed(() => [...this.name()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 140));
}
