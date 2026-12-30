import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-logout-confirm-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (authService.logoutConfirmOpen()) {
      <div
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        aria-describedby="logout-modal-desc"
        (click)="authService.cancelLogoutConfirmation()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <header class="modal-header">
            <h2 id="logout-modal-title" class="modal-title">¿Cerrar sesión?</h2>
            <p id="logout-modal-desc" class="modal-desc">
              Tendrás que volver a iniciar sesión para acceder al portal ministerial.
            </p>
          </header>

          <div class="modal-actions">
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              (click)="authService.cancelLogoutConfirmation()">
              Cancelar
            </button>
            <button
              type="button"
              class="btn btn-danger btn-sm"
              (click)="authService.confirmLogout()">
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(var(--scrim-rgb), 0.48);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      display: grid;
      place-items: center;
      padding: var(--space-4);
      animation: fade-in 160ms ease;
    }

    .modal-card {
      width: min(400px, 100%);
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-md);
      padding: clamp(1.35rem, 3vw, 1.75rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
      animation: pop-in 200ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .modal-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .modal-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.15rem;
      font-weight: 700;
      letter-spacing: var(--tracking-sub);
      color: var(--text-heading);
    }

    .modal-desc {
      margin: 0;
      font-size: 0.9rem;
      line-height: 1.55;
      color: var(--text-secondary);
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .btn-danger {
      background-color: var(--status-danger-text);
      color: var(--brand-white);
      border-color: transparent;
    }

    .btn-danger:hover:not(:disabled) {
      filter: brightness(0.92);
    }

    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes pop-in {
      from {
        opacity: 0;
        transform: translate3d(0, 6px, 0) scale(0.97);
      }
      to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .modal-backdrop,
      .modal-card {
        animation: none;
      }
    }
  `]
})
export class LogoutConfirmModalComponent {
  protected readonly authService = inject(AuthService);

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.authService.logoutConfirmOpen()) {
      this.authService.cancelLogoutConfirmation();
    }
  }
}
