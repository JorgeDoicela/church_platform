import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta } from '@angular/platform-browser';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { PublicBroadcastActiveService } from '../../../shared/broadcasts/public-broadcast-active.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { PublicFooterComponent } from '../../../shared/components/public-footer/public-footer.component';
import {
  IBSS_NAVBAR_BRAND,
  NavbarUserMenuItem,
  PUBLIC_USER_MENU_ITEMS,
  TopNavbarComponent,
  buildLiveAnnouncement,
  buildPublicNavbarActions,
  buildPublicNavbarItems,
  toNavbarUser
} from '../../../shared/components/top-navbar';
import { DonationChannelCardComponent } from '../components/donation-channel-card.component';
import { DonationFaqComponent } from '../components/donation-faq.component';
import { DonationFundsGridComponent } from '../components/donation-funds-grid.component';
import { DonationVerificationGateComponent } from '../components/donation-verification-gate.component';
import { DonationsHeroComponent } from '../components/donations-hero.component';
import { PublicDonationChannel, PublicDonationsOverview } from '../models/donations.models';
import { PublicDonationsApiService } from '../services/public-donations-api.service';

@Component({
  selector: 'app-donations-page',
  standalone: true,
  imports: [
    TopNavbarComponent,
    PublicFooterComponent,
    LoaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    DonationsHeroComponent,
    DonationChannelCardComponent,
    DonationVerificationGateComponent,
    DonationFundsGridComponent,
    DonationFaqComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-top-navbar
      [brand]="navbarBrand"
      [items]="navItems()"
      [actions]="navActions()"
      [announcement]="liveAnnouncement()"
      [user]="navbarUser()"
      [userMenuItems]="userMenuItems"
      behavior="smart-hide"
      variant="glass"
      alignment="grouped"
      [elevatedOnScroll]="true"
      [revealOnTopHover]="true"
      maxWidth="var(--public-navbar-max)"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()"
      (userMenuSelected)="onUserMenuSelected($event)">
    </app-top-navbar>

    <main class="donations-main">
      <app-donations-hero />

      <section id="canales-oficiales" class="public-section public-section-tinted donations-anchor" aria-labelledby="channels-heading">
        <div class="public-container stack-lg">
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
          } @else if (!overview().hasChannels) {
            <app-empty-state
              title="Canales de donación en configuración"
              description="Próximamente publicaremos los datos oficiales de transferencia bancaria y código QR de la iglesia." />
          } @else if (overview().requiresVerification && visibleChannels().length === 0) {
            <app-donation-verification-gate
              [siteKey]="overview().turnstileSiteKey"
              [theme]="themeService.theme()"
              [revealing]="revealing()"
              [errorMessage]="revealError()"
              [resetNonce]="resetNonce()"
              (verified)="onRevealChannels($event)" />
          } @else {
            <div class="channels-stack">
              @for (channel of visibleChannels(); track channel.id) {
                <app-donation-channel-card [channel]="channel" />
              }
            </div>
          }
        </div>
      </section>

      @if (!loading() && !error() && overview().funds.length > 0) {
        <section id="destinos-ofrenda" class="public-section public-section-white donations-anchor" aria-labelledby="funds-heading">
          <div class="public-container stack-lg">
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
        <section id="preguntas-frecuentes" class="public-section public-section-tinted donations-anchor" aria-labelledby="faq-heading">
          <div class="public-container">
            <app-donation-faq [faqs]="overview().faqs" />
          </div>
        </section>
      }
    </main>

    <app-public-footer [theme]="themeService.theme()" />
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

    .donations-anchor {
      scroll-margin-top: 64px;
    }

    .channels-stack {
      max-width: 1120px;
      width: 100%;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }
  `]
})
export class DonationsPageComponent implements OnInit {
  private readonly api = inject(PublicDonationsApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly meta = inject(Meta);
  private readonly publicBroadcastActive = inject(PublicBroadcastActiveService);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly hasLiveNow = signal(false);
  protected readonly navItems = computed(() => buildPublicNavbarItems(this.hasLiveNow()));
  protected readonly liveAnnouncement = computed(() => buildLiveAnnouncement(this.hasLiveNow()));
  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected readonly navActions = computed(() =>
    buildPublicNavbarActions(this.authService.isAuthenticated())
  );

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly revealing = signal(false);
  protected readonly revealError = signal<string | null>(null);
  protected readonly resetNonce = signal(0);
  protected readonly revealedChannels = signal<readonly PublicDonationChannel[]>([]);
  protected readonly overview = signal<PublicDonationsOverview>({
    channels: [],
    funds: [],
    faqs: [],
    hasChannels: false,
    requiresVerification: false,
    turnstileSiteKey: null
  });

  protected readonly visibleChannels = computed(() =>
    this.revealedChannels().length > 0 ? this.revealedChannels() : this.overview().channels
  );

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    this.destroyRef.onDestroy(() => {
      this.meta.updateTag({ name: 'robots', content: 'index, follow' });
    });

    this.publicBroadcastActive
      .getActive()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.hasLiveNow.set(Boolean(res.hasLiveNow)),
        error: () => this.hasLiveNow.set(false)
      });
    this.loadOverview();
  }

  protected loadOverview(): void {
    this.loading.set(true);
    this.error.set(null);
    this.revealError.set(null);
    this.revealedChannels.set([]);

    this.api
      .getOverview()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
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

  protected onRevealChannels(turnstileToken: string): void {
    this.revealing.set(true);
    this.revealError.set(null);

    this.api
      .revealChannels(turnstileToken)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (data) => {
        this.revealedChannels.set(data.channels);
        this.revealing.set(false);
      },
      error: (err: Error) => {
        this.revealError.set(
          err.message || 'No se pudo completar la verificación de seguridad. Intenta nuevamente.'
        );
        this.revealing.set(false);
        this.resetNonce.update((n) => n + 1);
      }
    });
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.logout();
    }
  }
}
