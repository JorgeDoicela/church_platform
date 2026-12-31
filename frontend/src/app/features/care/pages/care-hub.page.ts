import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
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
import { CareRequestFormComponent } from '../components/care-request-form.component';
import { CrisisSupportNoticeComponent } from '../components/crisis-support-notice.component';
import {
  CARE_CATEGORY_LABELS,
  CareGuideCategory,
  CareRequestType,
  PublicCareGuideSummary,
  PublicPastoralOverview
} from '../models/care.models';
import { PublicCareApiService } from '../services/public-care-api.service';

@Component({
  selector: 'app-care-hub-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    PublicFooterComponent,
    LoaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    CareRequestFormComponent,
    CrisisSupportNoticeComponent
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

    <main class="care-main">
      <section class="care-editorial-stage care-anchor" aria-labelledby="care-hero-heading">
        <div class="public-container stack-lg">
          <div class="hero-stack">
            <header class="hero-header">
              <p class="hero-kicker font-heading">CUIDADO PASTORAL · IBSS</p>
              <h1 id="care-hero-heading" class="hero-title">
                <span>Ayuda y </span>
                <span class="hero-title-accent">Esperanza</span>
              </h1>
            </header>

            <blockquote class="hero-verse">
              <p class="verse-text">
                “Cercano está Jehová a los quebrantados de corazón; y salva a los contritos de espíritu.”
              </p>
              <footer class="verse-ref">Salmo 34:18</footer>
            </blockquote>

            <div class="hero-actions">
              <button type="button" class="btn btn-primary" (click)="scrollToForm('PrayerRequest')">
                Pedir oración o consejería
              </button>
              @if (featuredGuide(); as featured) {
                <a class="btn btn-secondary" [routerLink]="['/ayuda', featured.slug]">
                  {{ featured.title }}
                </a>
              }
            </div>
          </div>

          @if (loading()) {
            <app-loader mode="block" size="md" label="Cargando guías de ayuda pastoral..." />
          } @else if (error()) {
            <div class="feedback-center">
              <app-error-banner [message]="error()" />
              <button type="button" class="btn btn-secondary btn-sm" (click)="loadOverview()">
                Reintentar
              </button>
            </div>
          } @else if (featuredGuide(); as featured) {
            <article class="gospel-feature" aria-labelledby="featured-guide-title">
              <div class="gospel-intro">
                <span class="public-eyebrow">{{ categoryLabel(featured.category) }}</span>
                <h2 id="featured-guide-title" class="gospel-title">{{ featured.title }}</h2>
                @if (featured.subtitle) {
                  <p class="gospel-subtitle">{{ featured.subtitle }}</p>
                }
              </div>

              <div class="gospel-body">
                <p class="gospel-summary">{{ featured.summary }}</p>
                <div class="gospel-actions">
                  <a class="btn btn-primary" [routerLink]="['/ayuda', featured.slug]">
                    Leer guía completa
                  </a>
                  <button
                    type="button"
                    class="btn btn-secondary"
                    (click)="scrollToForm('SalvationDecision', featured.slug)">
                    Quiero dar un paso de fe
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      </section>

      <section class="public-section public-section-white care-anchor" aria-labelledby="guides-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <span class="public-eyebrow">GUÍAS BÍBLICAS PARA MOMENTOS DIFÍCILES</span>
            <h2 id="guides-heading" class="public-heading">¿Qué estás atravesando hoy?</h2>
            <p class="public-subtitle">
              Elige un tema para leer consuelo bíblico, versículos clave y una oración guiada.
            </p>
          </div>

          @if (availableCategories().length > 1) {
            <div class="category-tabs-wrap">
              <div class="tabs" role="tablist" aria-label="Filtrar guías por tema">
                <button
                  type="button"
                  role="tab"
                  class="tab"
                  [class.active]="selectedCategory() === 'ALL'"
                  [attr.aria-selected]="selectedCategory() === 'ALL'"
                  (click)="selectedCategory.set('ALL')">
                  Todos los temas
                </button>
                @for (cat of availableCategories(); track cat) {
                  <button
                    type="button"
                    role="tab"
                    class="tab"
                    [class.active]="selectedCategory() === cat"
                    [attr.aria-selected]="selectedCategory() === cat"
                    (click)="selectedCategory.set(cat)">
                    {{ categoryLabel(cat) }}
                  </button>
                }
              </div>
            </div>
          }

          @if (!loading() && !error()) {
            @if (filteredGuides().length === 0) {
              <app-empty-state
                title="No hay guías disponibles en esta categoría"
                description="Puedes ver todos los temas o escribirnos directamente en el formulario de acompañamiento." />
            } @else {
              <div class="guides-editorial-grid">
                @for (guide of filteredGuides(); track guide.id) {
                  <article class="guide-entry">
                    <span class="public-eyebrow guide-eyebrow">{{ categoryLabel(guide.category) }}</span>
                    <h3 class="guide-title">
                      <a [routerLink]="['/ayuda', guide.slug]">{{ guide.title }}</a>
                    </h3>
                    <p class="guide-summary">{{ guide.summary }}</p>
                    <a class="guide-read-link" [routerLink]="['/ayuda', guide.slug]">
                      Leer guía →
                    </a>
                  </article>
                }
              </div>
            }
          }
        </div>
      </section>

      <section id="acompanamiento" class="public-section public-section-tinted care-anchor" aria-labelledby="care-form-heading">
        <div class="public-container">
          <div class="care-form-layout">
            <div class="care-form-intro">
              <span class="public-eyebrow">ACOMPAÑAMIENTO PASTORAL</span>
              <h2 id="care-form-heading" class="public-heading care-form-heading">
                Permítenos orar y caminar contigo
              </h2>
              <p class="care-form-subtitle">
                Nuestro equipo pastoral lee cada solicitud con respeto, discreción y confidencialidad.
                También puedes acercarte personalmente en nuestras reuniones en Quito o escribir a
                <a class="inline-mail" href="mailto:contacto&#64;ibss-ec.com">contacto&#64;ibss-ec.com</a>.
              </p>

              <app-crisis-support-notice />
            </div>

            <app-care-request-form
              [initialRequestType]="selectedRequestType()"
              [topicSlug]="selectedTopicSlug()"
              [requiresTurnstile]="overview().requiresTurnstile"
              [turnstileSiteKey]="overview().turnstileSiteKey"
              [theme]="themeService.theme()" />
          </div>
        </div>
      </section>
    </main>

    <app-public-footer [theme]="themeService.theme()" />
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }

    .care-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .care-anchor {
      scroll-margin-top: 64px;
      padding-block: clamp(3rem, 5vw, 4.5rem);
    }

    .care-editorial-stage {
      padding: clamp(2.5rem, 5vh, 3.75rem) var(--public-section-x) clamp(3.25rem, 6vw, 4.75rem);
      background: linear-gradient(180deg, var(--surface-card) 0%, var(--surface-canvas) 42%);
    }

    .hero-kicker {
      margin: 0;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--accent-eyebrow);
    }

    .hero-stack {
      width: 100%;
      max-width: 840px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
    }

    .hero-header {
      width: 100%;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
    }

    .hero-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(2.1rem, 4vw, 3.35rem);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: -0.032em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .hero-title-accent {
      background: var(--accent-gold-gradient);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }

    .hero-verse {
      margin: 0;
      width: 100%;
      max-width: 620px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.4rem;
    }

    .verse-text {
      margin: 0;
      font-size: clamp(1rem, 1.15vw, 1.12rem);
      font-style: italic;
      line-height: 1.6;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    .verse-ref {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
      padding-top: var(--space-2);
    }

    .feedback-center {
      max-width: 680px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
    }

    .gospel-feature {
      width: 100%;
      max-width: 1120px;
      margin-inline: auto;
      padding-top: clamp(2rem, 3.5vw, 3rem);
      border-top: 1px solid var(--border-subtle);
      display: grid;
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      gap: clamp(1.5rem, 4vw, 4rem);
      align-items: start;
    }

    .gospel-intro {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .gospel-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.5rem, 2.3vw, 2rem);
      font-weight: 700;
      line-height: 1.18;
      letter-spacing: -0.02em;
      color: var(--text-heading);
    }

    .gospel-subtitle {
      margin: 0;
      font-size: 1rem;
      line-height: 1.6;
      color: var(--text-secondary);
    }

    .gospel-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .gospel-summary {
      margin: 0;
      font-size: 1rem;
      line-height: 1.72;
      color: var(--text-secondary);
    }

    .gospel-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .category-tabs-wrap {
      display: flex;
      justify-content: center;
    }

    .guides-editorial-grid {
      width: 100%;
      max-width: 1220px;
      margin-inline: auto;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(2rem, 3.5vw, 3rem) clamp(1.75rem, 3.5vw, 3.25rem);
    }

    .guide-entry {
      padding-top: var(--space-5);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .guide-eyebrow {
      text-transform: uppercase;
    }

    .guide-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.18rem, 1.45vw, 1.35rem);
      font-weight: 700;
      line-height: 1.28;
      color: var(--text-heading);
    }

    .guide-title a {
      color: inherit;
      text-decoration: none;
      transition: color var(--transition-fast);
    }

    .guide-title a:hover {
      color: var(--accent-link);
    }

    .guide-summary {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.66;
      color: var(--text-secondary);
      flex: 1;
    }

    .guide-read-link {
      margin-top: var(--space-2);
      font-family: var(--font-heading);
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--text-heading);
      text-decoration: none;
      align-self: flex-start;
      transition: color var(--transition-fast);
    }

    .guide-read-link:hover {
      color: var(--accent-link);
    }

    .care-form-layout {
      width: 100%;
      max-width: 1200px;
      margin-inline: auto;
      display: grid;
      grid-template-columns: minmax(260px, 0.78fr) minmax(0, 1.22fr);
      gap: clamp(2rem, 5vw, 5rem);
      align-items: start;
    }

    .care-form-intro {
      position: sticky;
      top: 96px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .care-form-heading {
      margin: 0;
    }

    .care-form-subtitle {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.68;
      color: var(--text-secondary);
      max-width: 42ch;
    }

    .inline-mail {
      color: var(--text-heading);
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    @media (max-width: 1024px) {
      .guides-editorial-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 960px) {
      .gospel-feature,
      .care-form-layout {
        grid-template-columns: 1fr;
        gap: var(--space-6);
      }

      .care-form-intro {
        position: static;
      }

      .care-form-subtitle {
        max-width: 60ch;
      }
    }

    @media (max-width: 640px) {
      .hero-title {
        font-size: clamp(1.75rem, 7.2vw, 2.25rem);
      }

      .guides-editorial-grid {
        grid-template-columns: 1fr;
        gap: var(--space-5);
      }
    }
  `]
})
export class CareHubPageComponent implements OnInit {
  private readonly api = inject(PublicCareApiService);
  private readonly authService = inject(AuthService);
  private readonly broadcastActiveService = inject(PublicBroadcastActiveService);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly themeService = inject(ThemeService);

  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly overview = signal<PublicPastoralOverview>({
    guides: [],
    requiresTurnstile: false,
    turnstileSiteKey: null
  });
  protected readonly selectedCategory = signal<CareGuideCategory | 'ALL'>('ALL');
  protected readonly selectedRequestType = signal<CareRequestType>('PrayerRequest');
  protected readonly selectedTopicSlug = signal<string | null>(null);
  private readonly hasLiveNow = signal(false);

  protected readonly navItems = computed(() => buildPublicNavbarItems(this.hasLiveNow()));
  protected readonly navActions = computed(() => buildPublicNavbarActions(this.authService.isAuthenticated()));
  protected readonly liveAnnouncement = computed(() => buildLiveAnnouncement(this.hasLiveNow()));
  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  protected readonly featuredGuide = computed<PublicCareGuideSummary | null>(() => {
    const guides = this.overview().guides;
    return guides.find((g) => g.isFeatured) ?? guides.find((g) => g.category === 'Salvation') ?? null;
  });

  protected readonly availableCategories = computed<readonly CareGuideCategory[]>(() => {
    const seen = new Set<CareGuideCategory>();
    for (const guide of this.overview().guides) {
      seen.add(guide.category);
    }
    return Array.from(seen);
  });

  protected readonly filteredGuides = computed<readonly PublicCareGuideSummary[]>(() => {
    const cat = this.selectedCategory();
    const guides = this.overview().guides;
    if (cat === 'ALL') {
      return guides;
    }
    return guides.filter((g) => g.category === cat);
  });

  ngOnInit(): void {
    this.broadcastActiveService
      .getActive()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.hasLiveNow.set(Boolean(res.hasLiveNow)),
        error: () => this.hasLiveNow.set(false)
      });

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const tipo = params.get('tipo') as CareRequestType | null;
      const tema = params.get('tema');
      if (tipo && ['PrayerRequest', 'PastoralCounseling', 'SalvationDecision', 'UrgentSupport'].includes(tipo)) {
        this.selectedRequestType.set(tipo);
      }
      if (tema) {
        this.selectedTopicSlug.set(tema);
      }
    });

    this.loadOverview();
  }

  protected loadOverview(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api
      .getOverview()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.overview.set(data);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.error.set('No pudimos cargar las guías de ayuda en este momento. Intenta nuevamente.');
        }
      });
  }

  protected categoryLabel(category: CareGuideCategory): string {
    return (CARE_CATEGORY_LABELS[category] ?? category).toUpperCase();
  }

  protected scrollToForm(type: CareRequestType, topicSlug?: string): void {
    this.selectedRequestType.set(type);
    if (topicSlug) {
      this.selectedTopicSlug.set(topicSlug);
    }
    if (isPlatformBrowser(this.platformId)) {
      this.document.getElementById('acompanamiento')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.requestLogoutConfirmation();
    }
  }
}
