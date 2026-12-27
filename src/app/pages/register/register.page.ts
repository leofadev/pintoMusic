import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';

const sameAs = (other: string) => (control: AbstractControl): ValidationErrors | null =>
  control.parent && control.value !== control.parent.get(other)?.value ? { mismatch: true } : null;

type Field = 'name' | 'lastName' | 'email' | 'password' | 'confirm';

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth">
      <form class="auth-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <a class="back" routerLink="/app/inicio"><ion-icon name="chevron-back" /> Volver a la música</a>
        <h1>Crear cuenta</h1>
        <div class="row-2">
          <label class="field"><span>Nombre</span>
            <input formControlName="name" autocomplete="given-name" [attr.aria-invalid]="invalid('name')" />
            @if (invalid('name')) { <small class="field-error">Mínimo 2 letras.</small> }
          </label>
          <label class="field"><span>Apellido</span>
            <input formControlName="lastName" autocomplete="family-name" [attr.aria-invalid]="invalid('lastName')" />
            @if (invalid('lastName')) { <small class="field-error">Mínimo 2 letras.</small> }
          </label>
        </div>
        <label class="field"><span>Correo</span>
          <input type="email" formControlName="email" autocomplete="email" [attr.aria-invalid]="invalid('email')" />
          @if (invalid('email')) { <small class="field-error">Escribe un correo válido.</small> }
        </label>
        <label class="field"><span>Contraseña</span>
          <input type="password" formControlName="password" autocomplete="new-password" [attr.aria-invalid]="invalid('password')" />
          @if (invalid('password')) { <small class="field-error">Mínimo 8 caracteres, con letras y números.</small> }
        </label>
        <label class="field"><span>Confirmar contraseña</span>
          <input type="password" formControlName="confirm" autocomplete="new-password" [attr.aria-invalid]="invalid('confirm')" />
          @if (invalid('confirm')) { <small class="field-error">Las contraseñas no coinciden.</small> }
        </label>

        @if (error()) { <p class="error" role="alert"><ion-icon name="alert-circle" /> {{ error() }}</p> }

        <button type="submit" class="btn big" [disabled]="loading()">{{ loading() ? 'Creando…' : 'Crear cuenta' }}</button>
        <p class="muted center">¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a></p>
      </form>
    </main>
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private submitted = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
    confirm: ['', [Validators.required, sameAs('password')]],
  });

  constructor() {
    // Revalida la confirmación cuando cambia la contraseña
    this.form.controls.password.valueChanges.subscribe(() => this.form.controls.confirm.updateValueAndValidity());
  }

  invalid(name: Field): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const { name, lastName, email, password } = this.form.getRawValue();
      await this.auth.register({ name, lastName, email, password });
      this.toast.show('Cuenta creada. Ya puedes iniciar sesión.');
      await this.router.navigateByUrl('/login');
    } catch (e) {
      this.error.set((e as Error).message || 'No se pudo crear la cuenta');
    } finally {
      this.loading.set(false);
    }
  }
}
