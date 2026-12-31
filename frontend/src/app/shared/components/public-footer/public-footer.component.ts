import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-public-footer',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer id="contacto" class="footer">
      <div class="public-container-wide">
        <div class="footer-top">
          <a class="footer-brand" routerLink="/" aria-label="Iglesia Bautista Soberano Señor — Inicio">
            <img
              class="footer-logo"
              [src]="logoUrl()"
              alt="Logo oficial Iglesia Bautista Soberano Señor (IBSS)"
              width="36"
              height="44"
              loading="lazy"
              decoding="async" />
            <div class="footer-brand-names">
              <strong class="footer-brand-short font-heading">{{ churchShortName() }}</strong>
              <span class="footer-brand-full">{{ churchName() }}</span>
            </div>
          </a>

          <nav class="footer-nav" aria-label="Navegación del pie de página">
            <a routerLink="/conocenos" routerLinkActive="is-active">Conócenos</a>
            <a routerLink="/sermones" routerLinkActive="is-active">Sermones</a>
            <a routerLink="/envivo" routerLinkActive="is-active">En vivo</a>
            <a routerLink="/visitanos" routerLinkActive="is-active">Visítanos</a>
            <a routerLink="/ayuda" routerLinkActive="is-active">Ayuda</a>
            <a routerLink="/donaciones" routerLinkActive="is-active">Donaciones</a>
            <span class="footer-nav-sep" aria-hidden="true"></span>
            <a routerLink="/auth/login" routerLinkActive="is-active">Portal</a>
          </nav>
        </div>

        <div class="footer-bottom">
          <p class="footer-copy">© {{ currentYear }} {{ churchName() }}. Todos los derechos reservados.</p>
          <span class="footer-location">{{ locationLabel() }}</span>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      background-color: var(--surface-canvas);
      color: var(--text-primary);
      padding: var(--space-8) var(--public-section-x) var(--space-6);
      border-top: 1px solid var(--border-subtle);
    }

    .footer-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-6);
      flex-wrap: wrap;
    }

    .footer-brand {
      display: inline-flex;
      align-items: center;
      gap: var(--space-3);
      text-decoration: none;
    }

    .footer-logo {
      height: 38px;
      width: auto;
      object-fit: contain;
      display: block;
      flex-shrink: 0;
    }

    .footer-brand-names {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
    }

    .footer-brand-short {
      font-size: 0.98rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: var(--text-primary);
      line-height: 1.2;
    }

    .footer-brand-full {
      font-size: 0.78rem;
      color: var(--text-secondary);
      line-height: 1.3;
    }

    .footer-nav {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-5);
    }

    .footer-nav a {
      font-family: var(--font-heading);
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--text-secondary);
      text-decoration: none;
      transition: color var(--transition-fast);
    }

    .footer-nav a:hover,
    .footer-nav a.is-active {
      color: var(--accent-primary);
    }

    .footer-nav-sep {
      width: 1px;
      height: 14px;
      background-color: var(--border-strong);
    }

    .footer-bottom {
      margin-top: var(--space-6);
      padding-top: var(--space-5);
      padding-right: 4.5rem;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .footer-copy,
    .footer-location {
      margin: 0;
      font-size: 0.8rem;
      color: var(--text-secondary);
    }

    @media (max-width: 900px) {
      .footer-top {
        flex-direction: column;
        align-items: flex-start;
        gap: var(--space-5);
      }

      .footer-bottom {
        padding-right: 0;
        flex-direction: column;
        align-items: flex-start;
      }
    }

    @media (max-width: 640px) {
      .footer-nav-sep {
        display: none;
      }
    }
  `]
})
export class PublicFooterComponent {
  readonly churchShortName = input('IBSS');
  readonly churchName = input('Iglesia Bautista Soberano Señor');
  readonly locationLabel = input('Guamaní · Quito, Ecuador');
  readonly theme = input<'light' | 'dark'>('light');

  protected readonly currentYear = new Date().getFullYear();
  protected readonly logoUrl = computed(() =>
    this.theme() === 'dark' ? '/images/brand/logo-blanco.webp' : '/images/brand/logo.webp'
  );
}
