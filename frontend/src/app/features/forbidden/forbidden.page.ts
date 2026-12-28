import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden-page',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="forbidden-shell">
      <section class="card forbidden-card">
        <span class="public-eyebrow">ACCESO RESTRINGIDO · 403</span>
        <h1 class="forbidden-title">No tienes permisos para este módulo</h1>
        <p class="forbidden-copy">
          Tu cuenta actual no tiene asignados los permisos necesarios para abrir esta sección del portal ministerial.
          Si crees que es un error, contacta al administrador de la iglesia.
        </p>
        <div class="forbidden-actions">
          <a class="btn btn-primary btn-sm" routerLink="/">Volver al inicio</a>
          <a class="btn btn-secondary btn-sm" routerLink="/security">Ir a mi cuenta</a>
        </div>
      </section>
    </main>
  `,
  styles: [`
    .forbidden-shell {
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: var(--space-6);
      background-color: var(--surface-canvas);
    }

    .forbidden-card {
      width: min(540px, 100%);
      padding: clamp(2rem, 4vw, 3rem);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
    }

    .forbidden-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.4rem, 2.5vw, 1.85rem);
      font-weight: 700;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .forbidden-copy {
      margin: 0;
      font-size: 0.94rem;
      line-height: 1.65;
      color: var(--text-secondary);
      max-width: 44ch;
    }

    .forbidden-actions {
      margin-top: var(--space-3);
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
    }
  `]
})
export class ForbiddenPageComponent {}
