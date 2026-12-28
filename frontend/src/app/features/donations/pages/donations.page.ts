import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  IBSS_NAVBAR_BRAND,
  NavbarUserMenuItem,
  PUBLIC_USER_MENU_ITEMS,
  TopNavbarComponent,
  buildPublicNavbarActions,
  buildPublicNavbarItems,
  toNavbarUser
} from '../../../shared/components/top-navbar';
import { DonationChannelCardComponent } from '../components/donation-channel-card.component';
import { DonationFaqComponent } from '../components/donation-faq.component';
import { DonationFundsGridComponent } from '../components/donation-funds-grid.component';
import { DonationsHeroComponent } from '../components/donations-hero.component';
import { PublicDonationsOverview } from '../models/donations.models';
import { PublicDonationsApiService } from '../services/public-donations-api.service';

@Component({
  selector: 'app-donations-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    LoaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    DonationsHeroComponent,
    DonationChannelCardComponent,
    DonationFundsGridComponent,
    DonationFaqComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-top-navbar
      [brand]="navbarBrand"
      [items]="navItems"
      [actions]="navActions()"
      [user]="navbarUser()"
      [userMenuItems]="userMenuItems"
      behavior="smart-hide"
      variant="glass"
      alignment="grouped"
      [elevatedOnScroll]="true"
      maxWidth="var(--public-navbar-max)"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()"
      (userMenuSelected)="onUserMenuSelected($event)">
    </app-top-navbar>

    <main class="donations-main">
      <app-donations-hero />

      <section id="canales-oficiales" class="donations-section public-section-white" aria-labelledby="channels-heading">
        <div class="donations-container section-stack">
          <div class="public-section-header">
            <span class="public-eyebrow">CANALES OFICIALES</span>
            <h2 id="channels-heading" class="public-heading">Transferencia bancaria y código QR</h2>
            <p class="public-subtitle">
              Realiza tu diezmo u ofrenda de forma directa y segura a través de nuestras cuentas oficiales.
            </p>
          </div>

          @if (loading()) {
            <app-loader mode="block" size="md" label="Cargando canales oficiales de donación..." />
          } @else if (error()) {
            <div class="stack-sm">
              <app-error-banner [message]="error()" />
              <div>
                <button type="button" class="btn btn-secondary btn-sm" (click)="loadOverview()">
                  Reintentar
                </button>
              </div>
            </div>
          } @else if (overview().channels.length === 0) {
            <app-empty-state
              title="Canales de donación en configuración"
              description="Próximamente publicaremos los datos oficiales de transferencia bancaria y código QR de la iglesia." />
          } @else {
            <div class="channels-stack">
              @for (channel of overview().channels; track channel.id) {
                <app-donation-channel-card [channel]="channel" />
              }
            </div>
          }
        </div>
      </section>

      @if (!loading() && !error() && overview().funds.length > 0) {
        <section id="destinos-ofrenda" class="donations-section public-section-tinted" aria-labelledby="funds-heading">
          <div class="donations-container section-stack">
            <div class="public-section-header">
              <span class="public-eyebrow">DESTINOS DE OFRENDA</span>
              <h2 id="funds-heading" class="public-heading">¿En qué se invierte tu generosidad?</h2>
              <p class="public-subtitle">
                Puedes indicar el concepto sugerido en la referencia de tu transferencia bancaria para destinar tu aporte.
              </p>
            </div>

            <app-donation-funds-grid [funds]="overview().funds" />
          </div>
        </section>
      }

      @if (!loading() && !error() && overview().faqs.length > 0) {
        <section id="preguntas-frecuentes" class="donations-section public-section-white" aria-labelledby="faq-heading">
          <div class="donations-container section-stack">
            <div class="public-section-header">
              <span class="public-eyebrow">TRANSPARENCIA Y CONSULTAS</span>
              <h2 id="faq-heading" class="public-heading">Preguntas frecuentes</h2>
            </div>

            <app-donation-faq [faqs]="overview().faqs" />
          </div>
        </section>
      }
    </main>

    <footer class="donations-footer">
      <div class="donations-container footer-inner">
        <span class="footer-brand">Iglesia Bautista Soberano Señor (IBSS)</span>
        <nav class="footer-links" aria-label="Navegación de pie de página">
          <a routerLink="/">Inicio</a>
          <a routerLink="/conocenos">Conócenos</a>
          <a routerLink="/sermones">Sermones</a>
          <a routerLink="/visitanos">Visítanos</a>
          <a routerLink="/envivo">En vivo</a>
        </nav>
      </div>
    </footer>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }

    .donations-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .donations-section {
      padding: clamp(3.75rem, 6.5vw, 5.5rem) var(--public-section-x);
    }

    .donations-container {
      width: 100%;
      max-width: 1180px;
      margin-inline: auto;
    }

    .section-stack {
      display: flex;
      flex-direction: column;
      gap: clamp(2rem, 3.5vw, 2.85rem);
    }

    .channels-stack {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .donations-footer {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      padding: var(--space-6) var(--public-section-x);
    }

    .footer-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .footer-brand {
      font-size: 0.9rem;
      font-weight: 700;
    }

    .footer-links {
      display: flex;
      gap: var(--space-4);
      font-size: 0.85rem;
    }

    .footer-links a {
      color: var(--text-muted-on-dark);
      text-decoration: none;
    }

    .footer-links a:hover {
      color: var(--brand-sky);
    }
  `]
})
export class DonationsPageComponent implements OnInit {
  private readonly api = inject(PublicDonationsApiService);
  private readonly titleService = inject(Title);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly navItems = buildPublicNavbarItems();
  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected readonly navActions = computed(() =>
    buildPublicNavbarActions(this.authService.isAuthenticated())
  );

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly overview = signal<PublicDonationsOverview>({
    channels: [],
    funds: [],
    faqs: []
  });

  ngOnInit(): void {
    this.titleService.setTitle('Donaciones — Iglesia Bautista Soberano Señor');
    this.loadOverview();
  }

  protected loadOverview(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.getOverview().subscribe({
      next: (data) => {
        this.overview.set(data);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message || 'No se pudieron cargar los canales oficiales de donación.');
        this.loading.set(false);
      }
    });
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.logout();
    }
  }
}
