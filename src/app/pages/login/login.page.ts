import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth">
      <form class="auth-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <a class="back" routerLink="/app/inicio"><ion-icon name="chevron-back" /> Volver a la música</a>
        <h1>Iniciar sesión</h1>
        <p class="muted">Tu cuenta de Pinto Music guarda tus favoritos en el servidor. Es opcional.</p>

        <label class="field">
          <span>Correo</span>
          <input type="email" formControlName="email" autocomplete="email" [attr.aria-invalid]="invalid('email')" />
          @if (invalid('email')) { <small class="field-error">Escribe un correo válido.</small> }
        </label>
        <label class="field">
          <span>Contraseña</span>
          <input type="password" formControlName="password" autocomplete="current-password" [attr.aria-invalid]="invalid('password')" />
          @if (invalid('password')) { <small class="field-error">Escribe tu contraseña.</small> }
        </label>

        @if (error()) { <p class="error" role="alert"><ion-icon name="alert-circle" /> {{ error() }}</p> }

        <button type="submit" class="btn big" [disabled]="loading()">{{ loading() ? 'Entrando…' : 'Entrar' }}</button>
        <p class="muted center">¿No tienes cuenta? <a routerLink="/registro">Regístrate</a></p>
      </form>
    </main>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private submitted = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  invalid(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const { email, password } = this.form.getRawValue();
      const user = await this.auth.login(email, password);
      this.toast.show(`Hola, ${user.name}`);
      await this.router.navigateByUrl('/app/inicio');
    } catch (e) {
      this.error.set((e as Error).message || 'No se pudo iniciar sesión');
    } finally {
      this.loading.set(false);
    }
  }
}
