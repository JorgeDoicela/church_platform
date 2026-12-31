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
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { formatAppTitle } from '../../../core/routing/app-title.strategy';
import { ThemeService } from '../../../core/services/theme.service';
import { PublicBroadcastActiveService } from '../../../shared/broadcasts/public-broadcast-active.service';
import { BreadcrumbComponent, BreadcrumbItem } from '../../../shared/components/breadcrumb';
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
import { CareVideosSectionComponent } from '../components/care-videos-section.component';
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
    BreadcrumbComponent,
    LoaderComponent,
    ErrorBannerComponent,
    MarkdownContentComponent,
    CareVideosSectionComponent,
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
      <section class="public-section public-section-white guide-primary">
        <div class="public-container guide-shell stack-lg">
          <app-breadcrumb [items]="breadcrumbItems()" />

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
                <span class="public-eyebrow">{{ categoryLabel(g.category) }}</span>
                <h1 class="guide-detail-title">{{ g.title }}</h1>
                @if (g.subtitle) {
                  <p class="guide-detail-subtitle">{{ g.subtitle }}</p>
                }
              </header>

              @if (g.isCrisisTopic) {
                <app-crisis-support-notice [showTopDivider]="false" />
              }

              <div class="guide-columns" [class.has-aside]="g.anchorScriptures.length > 0">
                <div class="guide-main-col stack-lg">
                  <div class="guide-reading-body">
                    <app-markdown-content [content]="g.contentMarkdown" />
                  </div>

                  @if (g.relatedVideos.length > 0) {
                    <section class="related-sermons" aria-labelledby="related-videos-heading">
                      <span class="public-eyebrow">DEVOCIONALES EN VIDEO</span>
                      <h2 id="related-videos-heading" class="section-subtitle">Videos relacionados con este tema</h2>
                      <app-care-videos-section [videos]="g.relatedVideos" [showHeader]="false" />
                    </section>
                  }

                  @if (g.relatedSermons.length > 0) {
                    <section class="related-sermons" aria-labelledby="sermons-heading">
                      <span class="public-eyebrow">PARA PROFUNDIZAR</span>
                      <h2 id="sermons-heading" class="section-subtitle">Predicaciones recomendadas</h2>
                      <div class="related-sermons-list">
                        @for (sermon of g.relatedSermons; track sermon.id) {
                          <a class="related-sermon-row" [routerLink]="['/sermones', sermon.slug]">
                            <div class="related-sermon-copy">
                              <strong class="related-sermon-title">{{ sermon.title }}</strong>
                              <span class="related-sermon-meta">
                                {{ sermon.speakerName }}
                                @if (sermon.scriptureReference) {
                                  · {{ sermon.scriptureReference }}
                                }
                              </span>
                            </div>
                            <span class="related-link">Escuchar →</span>
                          </a>
                        }
                      </div>
                    </section>
                  }
                </div>

                @if (g.anchorScriptures.length > 0) {
                  <aside class="guide-aside" aria-labelledby="scriptures-heading">
                    <span class="public-eyebrow">ESCRITURAS PARA RECORDAR</span>
                    <h2 id="scriptures-heading" class="aside-heading">Promesas de la Palabra</h2>
                    <div class="scriptures-list">
                      @for (verse of g.anchorScriptures; track verse.reference) {
                        <blockquote class="scripture-row">
                          <p class="scripture-text">“{{ verse.text }}”</p>
                          <footer class="scripture-ref">{{ verse.reference }} · RVR1960</footer>
                        </blockquote>
                      }
                    </div>
                  </aside>
                }
              </div>
            </article>
          }
        </div>
      </section>

      @if (!loading() && !error() && guide(); as g) {
        @if (g.guidedPrayer) {
          <section class="public-section public-section-tinted" aria-labelledby="prayer-heading">
            <div class="public-container prayer-shell">
              <span class="public-eyebrow">UNA ORACIÓN PARA HOY</span>
              <h2 id="prayer-heading" class="public-heading">Si te cuesta encontrar palabras, puedes orar así</h2>
              <p class="prayer-text">“{{ g.guidedPrayer }}”</p>
            </div>
          </section>
        }

        <section class="public-section public-section-white" aria-labelledby="cta-heading">
          <div class="public-container cta-shell">
            <span class="public-eyebrow">NO CAMINES SOLO</span>
            <h2 id="cta-heading" class="public-heading">¿Deseas que oremos por ti o conversar con nosotros?</h2>
            <p class="public-subtitle">
              Como familia en Cristo, estamos aquí para escucharte y orar contigo. Puedes escribirnos con total confidencialidad.
            </p>
            <div class="cta-actions">
              <a
                class="btn btn-primary"
                routerLink="/ayuda"
                fragment="acompanamiento"
                [queryParams]="{
                  tipo: g.category === 'Salvation' ? 'SalvationDecision' : (g.isCrisisTopic ? 'UrgentSupport' : 'PastoralCounseling'),
                  tema: g.slug
                }">
                {{ g.category === 'Salvation' ? 'Compartir mi decisión de fe' : 'Solicitar acompañamiento confidencial' }}
              </a>
              <a class="btn btn-secondary" routerLink="/visitanos">
                Visítanos este domingo
              </a>
            </div>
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

    .guide-detail-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .guide-primary {
      padding-top: clamp(2.25rem, 4.2vw, 3.5rem);
    }

    .guide-shell {
      max-width: 1200px;
    }

    .guide-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      padding-bottom: var(--space-5);
      border-bottom: 1px solid var(--border-subtle);
    }

    .guide-detail-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.95rem, 3.4vw, 2.95rem);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: -0.03em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .guide-detail-subtitle {
      margin: 0;
      max-width: 68ch;
      font-size: clamp(1rem, 1.2vw, 1.12rem);
      line-height: 1.65;
      color: var(--text-secondary);
    }

    .guide-columns {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: clamp(2rem, 5vw, 4.5rem);
      align-items: start;
    }

    .guide-columns.has-aside {
      grid-template-columns: minmax(0, 1.35fr) minmax(300px, 0.8fr);
    }

    .guide-reading-body {
      max-width: 72ch;
      font-size: 1.03rem;
      line-height: 1.78;
    }

    .guide-aside {
      position: sticky;
      top: 96px;
      padding: var(--space-5) var(--space-6);
      border-radius: var(--radius-lg);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .aside-heading {
      margin: 0 0 var(--space-2);
      font-family: var(--font-heading);
      font-size: 1.2rem;
      font-weight: 700;
      color: var(--text-heading);
    }

    .related-sermons {
      padding-top: var(--space-6);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .section-subtitle {
      margin: 0 0 var(--space-3);
      font-family: var(--font-heading);
      font-size: clamp(1.25rem, 1.8vw, 1.55rem);
      font-weight: 700;
      color: var(--text-heading);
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
      padding-bottom: 0;
    }

    .scripture-text {
      margin: 0 0 var(--space-2);
      font-size: 0.96rem;
      font-style: italic;
      line-height: 1.68;
      color: var(--text-heading);
    }

    @media (max-width: 960px) {
      .guide-columns.has-aside {
        grid-template-columns: 1fr;
      }

      .guide-aside {
        position: static;
      }
    }

    .scripture-ref {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .related-sermons-list {
      border-top: 1px solid var(--border-subtle);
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
      color: var(--text-heading);
    }

    .related-sermon-copy {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .related-sermon-title {
      font-family: var(--font-heading);
      font-size: 1rem;
      font-weight: 700;
    }

    .related-sermon-meta {
      font-size: 0.88rem;
      color: var(--text-secondary);
    }

    .related-link {
      font-family: var(--font-heading);
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--text-heading);
      white-space: nowrap;
    }

    .related-sermon-row:hover .related-link {
      color: var(--accent-link);
    }

    .prayer-shell,
    .cta-shell {
      max-width: 760px;
      margin-inline: auto;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
    }

    .prayer-text {
      margin: 0;
      font-size: clamp(1.02rem, 1.25vw, 1.16rem);
      font-style: italic;
      line-height: 1.78;
      color: var(--text-secondary);
      max-width: 62ch;
      text-wrap: balance;
    }

    .cta-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
      padding-top: var(--space-2);
    }
  `]
})
export class CareGuideDetailPageComponent implements OnInit {
  private readonly api = inject(PublicCareApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);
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
  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  protected readonly breadcrumbItems = computed<readonly BreadcrumbItem[]>(() => {
    const current = this.guide();
    if (!current) {
      return [{ label: 'Ayuda', route: '/ayuda' }];
    }

    return [
      { label: 'Ayuda', route: '/ayuda' },
      { label: CARE_CATEGORY_LABELS[current.category] ?? current.category, route: '/ayuda' },
      { label: current.title }
    ];
  });

  ngOnInit(): void {
    this.broadcastActiveService
      .getActive()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.hasLiveNow.set(Boolean(res.hasLiveNow)),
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
            this.title.setTitle(formatAppTitle(detail.title));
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
    return (CARE_CATEGORY_LABELS[category] ?? category).toUpperCase();
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.requestLogoutConfirmation();
    }
  }
}
