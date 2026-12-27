import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toasts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="stack" role="status" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class.error]="t.kind === 'error'">
          <ion-icon [name]="t.kind === 'error' ? 'alert-circle' : 'checkmark'" />
          <span>{{ t.message }}</span>
          <button type="button" (click)="toast.dismiss(t.id)" aria-label="Cerrar aviso"><ion-icon name="close" /></button>
        </div>
      }
    </div>
  `,
  styles: `
    .stack { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); display: grid; gap: 8px; z-index: 50; width: min(440px, calc(100% - 24px)); }
    .toast { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: var(--toast-bg); color: var(--toast-text); box-shadow: 0 12px 30px -10px rgb(0 0 0 / 0.6); font-size: 0.9rem; animation: in 0.25s ease-out; }
    .toast ion-icon { font-size: 1.15rem; color: var(--accent); }
    .toast.error ion-icon { color: #ff6b6b; }
    button { background: none; border: 0; color: inherit; cursor: pointer; display: grid; place-items: center; opacity: 0.7; }
    @media (max-width: 900px) { .stack { bottom: 140px; } }
    @keyframes in { from { opacity: 0; transform: translateY(8px); } }
  `,
})
export class ToastsComponent {
  readonly toast = inject(ToastService);
}
