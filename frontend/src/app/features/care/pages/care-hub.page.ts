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
      <section class="public-section public-section-white care-hero-section" aria-labelledby="care-hero-heading">
        <div class="public-container stack-lg">
          <header class="care-hero">
            <p class="public-eyebrow">Cuidado Pastoral y Ayuda</p>
            <h1 id="care-hero-heading" class="care-hero-title font-heading">
              No tienes que caminar solo en medio de la prueba
            </h1>
            <p class="care-hero-subtitle">
              Ya sea que estés buscando cómo conocer a Cristo, atravesando depresión, ansiedad, duelo o un momento difícil, aquí encontrarás orientación bíblica clara y acompañamiento pastoral confidencial.
            </p>
            <div class="care-hero-actions">
              <button type="button" class="btn btn-primary" (click)="scrollToForm('PrayerRequest')">
                Pedir oración o consejería
              </button>
              @if (featuredGuide(); as featured) {
                <a class="btn btn-secondary" [routerLink]="['/ayuda', featured.slug]">
                  {{ featured.title }}
                </a>
              }
            </div>
          </header>

          @if (loading()) {
            <app-loader mode="block" size="md" label="Cargando guías de ayuda pastoral..." />
          } @else if (error()) {
            <div class="stack-sm">
              <app-error-banner [message]="error()" />
              <div>
                <button type="button" class="btn btn-secondary btn-sm" (click)="loadOverview()">
                  Reintentar
                </button>
              </div>
            </div>
          } @else {
            @if (featuredGuide(); as featured) {
              <article class="featured-gospel" aria-labelledby="featured-guide-title">
                <div class="featured-gospel-content">
                  <p class="eyebrow featured-eyebrow">{{ categoryLabel(featured.category) }}</p>
                  <h2 id="featured-guide-title" class="font-heading featured-title">{{ featured.title }}</h2>
                  @if (featured.subtitle) {
                    <p class="featured-subtitle">{{ featured.subtitle }}</p>
                  }
                  <p class="featured-summary">{{ featured.summary }}</p>
                  <div class="featured-actions">
                    <a class="btn btn-gold" [routerLink]="['/ayuda', featured.slug]">
                      Leer guía completa
                    </a>
                    <button
                      type="button"
                      class="btn btn-outline-light"
                      (click)="scrollToForm('SalvationDecision', featured.slug)">
                      Quiero dar un paso de fe
                    </button>
                  </div>
                </div>
              </article>
            }
          }
        </div>
      </section>

      <section class="public-section public-section-tinted" aria-labelledby="guides-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <p class="public-eyebrow">Guías bíblicas para momentos difíciles</p>
            <h2 id="guides-heading" class="public-heading font-heading">¿Qué estás atravesando hoy?</h2>
            <p class="public-subtitle">
              Elige un tema para leer consuelo bíblico, versículos clave y una oración guiada.
            </p>
          </div>

          @if (availableCategories().length > 1) {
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
          }

          @if (!loading() && !error()) {
            @if (filteredGuides().length === 0) {
              <app-empty-state
                title="No hay guías disponibles en esta categoría"
                description="Puedes ver todos los temas o escribirnos directamente en el formulario de acompañamiento." />
            } @else {
              <div class="guides-grid">
                @for (guide of filteredGuides(); track guide.id) {
                  <article class="card guide-card">
                    <div class="guide-card-body">
                      <p class="eyebrow guide-category">{{ categoryLabel(guide.category) }}</p>
                      <h3 class="font-heading guide-title">
                        <a [routerLink]="['/ayuda', guide.slug]">{{ guide.title }}</a>
                      </h3>
                      <p class="guide-summary">{{ guide.summary }}</p>
                    </div>
                    <div class="guide-card-footer">
                      <a class="guide-read-link font-heading" [routerLink]="['/ayuda', guide.slug]">
                        Leer guía →
                      </a>
                    </div>
                  </article>
                }
              </div>
            }
          }
        </div>
      </section>

      <section id="acompanamiento" class="public-section public-section-white care-form-section" aria-labelledby="care-form-heading">
        <div class="public-container stack-lg">
          <div class="care-form-layout">
            <div class="care-form-aside stack">
              <div>
                <p class="public-eyebrow">Acompañamiento pastoral</p>
                <h2 id="care-form-heading" class="public-heading font-heading">Permítenos orar y caminar contigo</h2>
                <p class="public-subtitle">
                  Nuestro equipo pastoral lee cada solicitud con respeto, discreción y confidencialidad. También puedes acercarte personalmente en nuestras reuniones en Quito o escribir a contacto&#64;ibss-ec.com.
                </p>
              </div>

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

    <app-public-footer />
  `,
  styles: [`
    .care-main {
      padding-top: var(--public-navbar-height, 64px);
    }

    .care-hero {
      max-width: 780px;
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .care-hero-title {
      margin: 0;
      font-size: clamp(2rem, 4vw, 3rem);
      line-height: 1.12;
      letter-spacing: -0.025em;
      color: var(--text-primary);
    }

    .care-hero-subtitle {
      margin: 0;
      font-size: clamp(1rem, 1.4vw, 1.125rem);
      line-height: 1.7;
      color: var(--text-secondary);
      max-width: 66ch;
    }

    .care-hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      padding-top: var(--space-2);
    }

    .featured-gospel {
      background-color: var(--surface-sidebar);
      color: var(--brand-white);
      border-radius: var(--radius-xl);
      padding: clamp(1.75rem, 4vw, 3rem);
      box-shadow: var(--shadow-md);
    }

    .featured-gospel-content {
      max-width: 740px;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .featured-eyebrow {
      color: var(--brand-sky);
      margin: 0;
    }

    .featured-title {
      margin: 0;
      font-size: clamp(1.5rem, 3vw, 2.2rem);
      color: var(--brand-white);
      line-height: 1.2;
    }

    .featured-subtitle {
      margin: 0;
      font-size: 1.05rem;
      color: rgba(255, 255, 255, 0.88);
      line-height: 1.5;
    }

    .featured-summary {
      margin: 0;
      color: rgba(255, 255, 255, 0.78);
      line-height: 1.65;
    }

    .featured-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      padding-top: var(--space-2);
    }

    .guides-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--space-5);
    }

    .guide-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: var(--space-6);
      gap: var(--space-5);
    }

    .guide-card-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .guide-category {
      margin: 0;
      color: var(--text-secondary);
    }

    .guide-title {
      margin: 0;
      font-size: 1.2rem;
      line-height: 1.3;
    }

    .guide-title a {
      color: var(--text-primary);
      text-decoration: none;
    }

    .guide-title a:hover {
      color: var(--accent-primary);
    }

    .guide-summary {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.65;
      font-size: 0.95rem;
    }

    .guide-card-footer {
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }

    .guide-read-link {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--accent-primary);
      text-decoration: none;
    }

    .guide-read-link:hover {
      text-decoration: underline;
    }

    .care-form-layout {
      display: grid;
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      gap: clamp(1.5rem, 4vw, 3.5rem);
      align-items: start;
    }

    @media (max-width: 1024px) {
      .guides-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .care-form-layout {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 640px) {
      .guides-grid {
        grid-template-columns: 1fr;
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
  protected readonly navbarUser = computed(() => toNavbarUser(this.authService.user()));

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
        next: (active) => this.hasLiveNow.set(Boolean(active)),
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
    return CARE_CATEGORY_LABELS[category] ?? category;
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
