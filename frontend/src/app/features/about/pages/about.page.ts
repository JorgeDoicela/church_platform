import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { PublicBroadcastActiveService } from '../../../shared/broadcasts/public-broadcast-active.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { PublicFooterComponent } from '../../../shared/components/public-footer/public-footer.component';
import { PublicMinistriesService } from '../../../shared/ministries/public-ministries.service';
import { PublicChurchMinistry } from '../../../shared/ministries/public-ministry.models';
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
import { AboutBeliefsComponent } from '../components/about-beliefs.component';
import { AboutHeroComponent } from '../components/about-hero.component';
import { AboutHistoryComponent } from '../components/about-history.component';
import { AboutMinistriesComponent } from '../components/about-ministries.component';
import { AboutMissionVisionComponent } from '../components/about-mission-vision.component';
import { AboutPastorComponent } from '../components/about-pastor.component';
import { ABOUT_PAGE_CONTENT } from '../data/about.content';

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    PublicFooterComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoaderComponent,
    AboutHeroComponent,
    AboutMissionVisionComponent,
    AboutHistoryComponent,
    AboutPastorComponent,
    AboutBeliefsComponent,
    AboutMinistriesComponent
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

    <main class="about-main">
      <app-about-hero [hero]="content.hero" />

      <section id="mision-vision" class="public-section public-section-tinted about-anchor" aria-label="Misión y Visión">
        <div class="public-container">
          <app-about-mission-vision [missionVision]="content.missionVision" />
        </div>
      </section>

      <section id="historia" class="public-section public-section-white about-anchor" aria-labelledby="history-heading">
        <div class="public-container">
          <app-about-history [history]="content.history" />
        </div>
      </section>

      <section id="pastor" class="public-section public-section-tinted about-anchor" aria-labelledby="pastor-heading">
        <div class="public-container">
          <app-about-pastor [pastor]="content.pastor" />
        </div>
      </section>

      <section id="ministerios" class="public-section public-section-white about-anchor" aria-labelledby="ministries-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <span class="public-eyebrow">VIDA EN COMUNIDAD</span>
            <h2 id="ministries-heading" class="public-heading">Ministerios y espacios semanales</h2>
            <p class="public-subtitle">
              Hay un lugar para cada etapa de la vida en {{ content.churchFullName }}.
            </p>
          </div>
          @if (ministriesLoading()) {
            <app-loader mode="block" size="md" label="Cargando ministerios..." />
          } @else if (ministriesError()) {
            <div class="ministries-feedback">
              <app-error-banner [message]="ministriesError()" />
              <button type="button" class="btn btn-secondary btn-sm" (click)="loadMinistries(true)">
                Reintentar
              </button>
            </div>
          } @else if (ministries().length === 0) {
            <app-empty-state
              title="Pronto publicaremos nuestros ministerios"
              description="Estamos actualizando los espacios semanales de comunidad y servicio." />
          } @else {
            <app-about-ministries [ministries]="ministries()" />
          }
        </div>
      </section>

      <section id="que-creemos" class="public-section public-section-tinted about-anchor" aria-labelledby="beliefs-heading">
        <div class="public-container">
          <app-about-beliefs [beliefs]="content.beliefs" />
        </div>
      </section>

      <section class="public-section public-section-white about-closing" aria-labelledby="about-cta-heading">
        <div class="public-container closing-inner">
          <div class="closing-copy">
            <span class="public-eyebrow">TE ESPERAMOS ESTE DOMINGO</span>
            <h2 id="about-cta-heading" class="closing-title">Ven y conoce a nuestra familia en Cristo</h2>
            <p class="closing-subtitle">
              Nuestras puertas están abiertas cada semana en Guamaní - Cornejo, Quito. Acompáñanos presencialmente
              o explora nuestras predicaciones.
            </p>
          </div>

          <div class="closing-actions">
            <a routerLink="/visitanos" class="btn btn-primary">Planificar mi visita</a>
            <a routerLink="/sermones" class="btn btn-secondary">Explorar sermones</a>
          </div>
        </div>
      </section>
    </main>

    <app-public-footer
      [churchShortName]="content.churchShortName"
      [churchName]="content.churchFullName"
      [locationLabel]="content.locationLabel"
      [theme]="themeService.theme()" />
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }

    .about-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .about-anchor {
      scroll-margin-top: 64px;
    }

    .ministries-feedback {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
      max-width: 640px;
      margin-inline: auto;
      width: 100%;
    }

    .closing-inner {
      width: 100%;
      max-width: 1340px;
      margin-inline: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: clamp(1.5rem, 4vw, 3.5rem);
    }

    .closing-copy {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      text-align: left;
      gap: var(--space-2);
      min-width: 0;
    }

    .closing-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.65rem, 2.7vw, 2.35rem);
      font-weight: 700;
      line-height: 1.15;
      letter-spacing: var(--tracking-display);
      color: var(--text-heading);
    }

    .closing-subtitle {
      margin: 0;
      max-width: 68ch;
      font-size: clamp(0.95rem, 1.15vw, 1.05rem);
      line-height: 1.6;
      color: var(--text-secondary);
    }

    .closing-actions {
      flex: 0 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-3);
    }

    @media (max-width: 860px) {
      .closing-inner {
        flex-direction: column;
        align-items: flex-start;
      }

      .closing-actions {
        width: 100%;
      }
    }
  `]
})
export class AboutPageComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly publicBroadcastActive = inject(PublicBroadcastActiveService);
  private readonly publicMinistries = inject(PublicMinistriesService);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly content = ABOUT_PAGE_CONTENT;
  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly hasLiveNow = signal(false);
  protected readonly ministries = signal<readonly PublicChurchMinistry[]>([]);
  protected readonly ministriesLoading = signal(true);
  protected readonly ministriesError = signal<string | null>(null);
  protected readonly navItems = computed(() => buildPublicNavbarItems(this.hasLiveNow()));
  protected readonly liveAnnouncement = computed(() => buildLiveAnnouncement(this.hasLiveNow()));
  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected readonly navActions = computed(() =>
    buildPublicNavbarActions(this.authService.isAuthenticated())
  );

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  ngOnInit(): void {
    this.publicBroadcastActive
      .getActive()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.hasLiveNow.set(Boolean(res.hasLiveNow)),
        error: () => this.hasLiveNow.set(false)
      });

    this.loadMinistries();
  }

  protected loadMinistries(forceRefresh = false): void {
    this.ministriesLoading.set(true);
    this.ministriesError.set(null);

    this.publicMinistries
      .listActive(forceRefresh)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.ministries.set(items);
          this.ministriesLoading.set(false);
        },
        error: () => {
          this.ministriesError.set('No pudimos cargar los ministerios en este momento. Intenta nuevamente.');
          this.ministriesLoading.set(false);
        }
      });
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.requestLogoutConfirmation();
    }
  }
}
