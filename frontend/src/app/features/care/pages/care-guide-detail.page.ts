import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { PublicBroadcastActiveService } from '../../../shared/broadcasts/public-broadcast-active.service';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { MarkdownContentComponent } from '../../../shared/components/markdown-content/markdown-content.component';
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
import { CrisisSupportNoticeComponent } from '../components/crisis-support-notice.component';
import {
  CARE_CATEGORY_LABELS,
  CareGuideCategory,
  PublicCareGuideDetail
} from '../models/care.models';
import { PublicCareApiService } from '../services/public-care-api.service';

@Component({
  selector: 'app-care-guide-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    PublicFooterComponent,
    LoaderComponent,
    ErrorBannerComponent,
    MarkdownContentComponent,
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

    <main class="guide-detail-main">
      <section class="public-section public-section-white">
        <div class="public-container guide-detail-container stack-lg">
          <nav class="guide-breadcrumb" aria-label="Ruta de navegación">
            <a routerLink="/ayuda" class="back-link font-heading">← Volver a Ayuda y Cuidado Pastoral</a>
          </nav>

          @if (loading()) {
            <app-loader mode="block" size="md" label="Cargando guía pastoral..." />
          } @else if (error()) {
            <div class="stack">
              <app-error-banner [message]="error()" />
              <div>
                <a routerLink="/ayuda" class="btn btn-secondary">Ver todas las guías</a>
              </div>
            </div>
          } @else if (guide(); as g) {
            <article class="stack-lg">
              <header class="guide-header">
                <p class="public-eyebrow">{{ categoryLabel(g.category) }}</p>
                <h1 class="guide-detail-title font-heading">{{ g.title }}</h1>
                @if (g.subtitle) {
                  <p class="guide-detail-subtitle">{{ g.subtitle }}</p>
                }
              </header>

              @if (g.isCrisisTopic) {
                <app-crisis-support-notice />
              }

              <div class="guide-reading-body">
                <app-markdown-content [content]="g.contentMarkdown" />
              </div>

              @if (g.anchorScriptures.length > 0) {
                <section class="scriptures-section" aria-labelledby="scriptures-heading">
                  <h2 id="scriptures-heading" class="section-subtitle font-heading">Promesas de la Palabra para hoy</h2>
                  <div class="scriptures-list">
                    @for (verse of g.anchorScriptures; track verse.reference) {
                      <blockquote class="scripture-row">
                        <p class="scripture-text">«{{ verse.text }}»</p>
                        <footer class="scripture-ref font-heading">{{ verse.reference }} (RVR1960)</footer>
                      </blockquote>
                    }
                  </div>
                </section>
              }

              @if (g.guidedPrayer) {
                <section class="prayer-section card" aria-labelledby="prayer-heading">
                  <p class="eyebrow">Una oración para hoy</p>
                  <h2 id="prayer-heading" class="section-subtitle font-heading">Si te cuesta encontrar palabras, puedes orar así</h2>
                  <p class="prayer-text">{{ g.guidedPrayer }}</p>
                </section>
              }

              @if (g.relatedSermons.length > 0) {
                <section class="related-sermons" aria-labelledby="sermons-heading">
                  <h2 id="sermons-heading" class="section-subtitle font-heading">Predicaciones recomendadas</h2>
                  <div class="related-sermons-list">
                    @for (sermon of g.relatedSermons; track sermon.id) {
                      <a class="related-sermon-row" [routerLink]="['/sermones', sermon.slug]">
                        <div>
                          <strong class="font-heading">{{ sermon.title }}</strong>
                          <span class="text-muted">
                            {{ sermon.speakerName }}
                            @if (sermon.scriptureReference) {
                              · {{ sermon.scriptureReference }}
                            }
                          </span>
                        </div>
                        <span class="font-heading related-link">Escuchar →</span>
                      </a>
                    }
                  </div>
                </section>
              }

              <section class="guide-cta-band" aria-labelledby="cta-heading">
                <div class="stack-sm">
                  <p class="eyebrow cta-eyebrow">No camines solo</p>
                  <h2 id="cta-heading" class="font-heading cta-title">¿Deseas que oremos por ti o conversar con un pastor?</h2>
                  <p class="cta-desc">
                    Puedes escribirnos con total confidencialidad. Nuestro equipo pastoral leerá tu solicitud con cuidado y respeto.
                  </p>
                </div>
                <div class="cta-actions">
                  <a
                    class="btn btn-gold"
                    routerLink="/ayuda"
                    fragment="acompanamiento"
                    [queryParams]="{
                      tipo: g.category === 'Salvation' ? 'SalvationDecision' : (g.isCrisisTopic ? 'UrgentSupport' : 'PastoralCounseling'),
                      tema: g.slug
                    }">
                    {{ g.category === 'Salvation' ? 'Compartir mi decisión de fe' : 'Solicitar acompañamiento confidencial' }}
                  </a>
                  <a class="btn btn-outline-light" routerLink="/visitanos">
                    Visítanos este domingo
                  </a>
                </div>
              </section>
            </article>
          }
        </div>
      </section>
    </main>

    <app-public-footer />
  `,
  styles: [`
    .guide-detail-main {
      padding-top: var(--public-navbar-height, 64px);
    }

    .guide-detail-container {
      max-width: 820px;
    }

    .back-link {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--accent-primary);
      text-decoration: none;
    }

    .back-link:hover {
      text-decoration: underline;
    }

    .guide-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .guide-detail-title {
      margin: 0;
      font-size: clamp(1.9rem, 3.8vw, 2.75rem);
      line-height: 1.15;
      letter-spacing: -0.02em;
      color: var(--text-primary);
    }

    .guide-detail-subtitle {
      margin: 0;
      font-size: 1.1rem;
      line-height: 1.6;
      color: var(--text-secondary);
    }

    .guide-reading-body {
      max-width: 68ch;
      font-size: 1.02rem;
      line-height: 1.75;
    }

    .section-subtitle {
      margin: 0 0 var(--space-4);
      font-size: 1.35rem;
      color: var(--text-primary);
    }

    .scriptures-list {
      display: flex;
      flex-direction: column;
    }

    .scripture-row {
      margin: 0;
      padding: var(--space-4) 0;
      border-bottom: 1px solid var(--border-subtle);
    }

    .scripture-row:last-child {
      border-bottom: 0;
    }

    .scripture-text {
      margin: 0 0 var(--space-2);
      font-size: 1.05rem;
      line-height: 1.7;
      color: var(--text-primary);
    }

    .scripture-ref {
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--text-secondary);
    }

    .prayer-section {
      padding: var(--space-6);
    }

    .prayer-text {
      margin: 0;
      font-size: 1.02rem;
      line-height: 1.75;
      color: var(--text-secondary);
      font-style: italic;
    }

    .related-sermons-list {
      display: flex;
      flex-direction: column;
    }

    .related-sermon-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: var(--space-4) 0;
      border-bottom: 1px solid var(--border-subtle);
      text-decoration: none;
      color: var(--text-primary);
    }

    .related-sermon-row div {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .related-link {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--accent-primary);
      white-space: nowrap;
    }

    .guide-cta-band {
      background-color: var(--surface-sidebar);
      color: var(--brand-white);
      border-radius: var(--radius-xl);
      padding: clamp(1.5rem, 3.5vw, 2.5rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .cta-eyebrow {
      color: var(--brand-sky);
      margin: 0;
    }

    .cta-title {
      margin: 0;
      font-size: 1.45rem;
      color: var(--brand-white);
    }

    .cta-desc {
      margin: 0;
      color: rgba(255, 255, 255, 0.8);
      line-height: 1.65;
    }

    .cta-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }
  `]
})
export class CareGuideDetailPageComponent implements OnInit {
  private readonly api = inject(PublicCareApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly broadcastActiveService = inject(PublicBroadcastActiveService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly themeService = inject(ThemeService);

  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly guide = signal<PublicCareGuideDetail | null>(null);
  private readonly hasLiveNow = signal(false);

  protected readonly navItems = computed(() => buildPublicNavbarItems(this.hasLiveNow()));
  protected readonly navActions = computed(() => buildPublicNavbarActions(this.authService.isAuthenticated()));
  protected readonly liveAnnouncement = computed(() => buildLiveAnnouncement(this.hasLiveNow()));
  protected readonly navbarUser = computed(() => toNavbarUser(this.authService.user()));

  ngOnInit(): void {
    this.broadcastActiveService
      .getActive()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (active) => this.hasLiveNow.set(Boolean(active)),
        error: () => this.hasLiveNow.set(false)
      });

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const slug = params.get('slug');
      if (!slug) {
        this.loading.set(false);
        this.error.set('Guía no encontrada.');
        return;
      }

      this.loading.set(true);
      this.error.set(null);
      this.api
        .getGuideBySlug(slug)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (detail) => {
            this.guide.set(detail);
            this.loading.set(false);
          },
          error: () => {
            this.guide.set(null);
            this.loading.set(false);
            this.error.set('No pudimos encontrar esta guía de ayuda o ya no está disponible.');
          }
        });
    });
  }

  protected categoryLabel(category: CareGuideCategory): string {
    return CARE_CATEGORY_LABELS[category] ?? category;
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.requestLogoutConfirmation();
    }
  }
}
