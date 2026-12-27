import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ACCENTS, ThemeService } from '../core/theme.service';
import { ToastService } from '../core/toast.service';

/** Tema claro/oscuro, color de acento y cuenta del proyecto */
@Component({
  selector: 'app-settings-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterLink],
  template: `
    <div class="group">
      <span class="label">Apariencia</span>
      <button type="button" class="row" (click)="theme.toggleMode()">
        <ion-icon [name]="theme.mode() === 'dark' ? 'sunny' : 'moon'" />
        {{ theme.mode() === 'dark' ? 'Tema claro' : 'Tema oscuro' }}
      </button>
      <div class="accents" role="radiogroup" aria-label="Color de acento">
        @for (a of accents; track a.id) {
          <button type="button" role="radio" class="dot" [style.background]="a.color" [attr.aria-checked]="theme.accent() === a.id"
            [attr.aria-label]="a.label" [title]="a.label" (click)="theme.accent.set(a.id)">
            @if (theme.accent() === a.id) { <ion-icon name="checkmark" /> }
          </button>
        }
      </div>
    </div>
    <div class="group">
      <span class="label">Cuenta Pinto Music</span>
      @if (auth.user(); as user) {
        <span class="who"><ion-icon name="person-circle-outline" /> {{ user.name }}</span>
        <button type="button" class="row" (click)="logout()"><ion-icon name="log-out-outline" /> Cerrar sesión</button>
      } @else {
        <a class="row" routerLink="/login"><ion-icon name="log-in-outline" /> Iniciar sesión</a>
        <span class="note">Opcional: sincroniza tus favoritos con el servidor.</span>
      }
    </div>
  `,
  styles: `
    :host { display: grid; gap: 18px; }
    .group { display: grid; gap: 6px; }
    .label { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
    .row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: none; border: 0; color: var(--text); font: inherit; font-size: 0.9rem; cursor: pointer; text-decoration: none; }
    .row:hover { background: var(--surface-2); }
    .row ion-icon, .who ion-icon { font-size: 1.15rem; }
    .who { display: flex; align-items: center; gap: 10px; padding: 4px 10px; font-weight: 600; }
    .note { color: var(--muted); font-size: 0.78rem; padding: 0 10px; }
    .accents { display: flex; gap: 10px; padding: 4px 10px; }
    .dot { width: 26px; height: 26px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; display: grid; place-items: center; color: #000; font-size: 0.9rem; }
    .dot[aria-checked='true'] { border-color: var(--text); }
  `,
})
export class SettingsPanelComponent {
  readonly theme = inject(ThemeService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  readonly accents = ACCENTS;

  logout(): void {
    this.auth.logout();
    this.toast.show('Sesión cerrada');
  }
}
