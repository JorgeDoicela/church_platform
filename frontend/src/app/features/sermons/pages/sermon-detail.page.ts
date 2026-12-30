import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, filter, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { formatAppTitle } from '../../../core/routing/app-title.strategy';
import { MEDIA_FEATURE_FLAGS } from '../../../core/config/feature-flags';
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
import { SermonCardComponent } from '../components/sermon-card.component';
import { SermonNotesViewerComponent } from '../components/sermon-notes-viewer.component';
import { SermonPlayerComponent } from '../components/sermon-player.component';
import { PublicSermonDetail } from '../models/sermons.models';
import { PublicSermonsApiService } from '../services/public-sermons-api.service';
import {
  formatSermonDate,
  formatSermonDuration,
  shouldDisplaySpeakerRole
} from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    PublicFooterComponent,
    SermonPlayerComponent,
    SermonNotesViewerComponent,
    SermonCardComponent,
    LoaderComponent,
    EmptyStateComponent,
    ErrorBannerComponent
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

    <main class="detail-main">
      @if (error()) {
        <div class="detail-error-wrap">
          <app-error-banner [message]="error()" />
        </div>
      }

      @if (loading()) {
        <section class="theater-stage" aria-busy="true">
          <div class="public-container theater-stack">
            <div class="stage-skeleton">
              <app-loader mode="block" size="md" tone="brand" label="Cargando sermón..." />
            </div>
          </div>
        </section>
      } @else if (!sermon()) {
        <section class="public-section public-section-white">
          <div class="public-container">
            <app-empty-state
              title="Sermón no encontrado"
              description="Es posible que este sermón aún no esté publicado o el enlace haya cambiado.">
              <a routerLink="/sermones" class="btn btn-primary btn-sm">Volver a sermones</a>
            </app-empty-state>
          </div>
        </section>
      } @else if (sermon(); as item) {
        <section class="theater-stage" aria-labelledby="sermon-detail-title">
          <div class="public-container theater-stack">
            <nav class="breadcrumb" aria-label="Ruta de navegación">
              <ol class="breadcrumb-list">
                <li class="breadcrumb-item">
                  <a class="breadcrumb-link breadcrumb-back" routerLink="/sermones">
                    <svg
                      class="breadcrumb-back-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true">
                      <path d="M19 12H5" />
                      <path d="M12 19l-7-7 7-7" />
                    </svg>
                    <span>Sermones</span>
                  </a>
                </li>
                @if (item.seriesSlug && item.seriesTitle) {
                  <li class="breadcrumb-sep" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </li>
                  <li class="breadcrumb-item">
                    <a
                      class="breadcrumb-link"
                      [routerLink]="['/sermones']"
                      [queryParams]="{ series: item.seriesSlug }">
                      {{ item.seriesTitle }}
                    </a>
                  </li>
                }
                <li class="breadcrumb-sep" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </li>
                <li class="breadcrumb-item breadcrumb-current" aria-current="page">
                  <span class="breadcrumb-current-text" [title]="item.title">{{ item.title }}</span>
                </li>
              </ol>
            </nav>

            <app-sermon-player [sermon]="item" />

            <header class="theater-header">
              <div class="theater-info">
                <div class="theater-kicker">
                  @if (item.seriesTitle) {
                    @if (item.seriesSlug) {
                      <a
                        class="kicker-series"
                        [routerLink]="['/sermones']"
                        [queryParams]="{ series: item.seriesSlug }">
                        {{ item.seriesTitle }}
                      </a>
                    } @else {
                      <span class="kicker-series">{{ item.seriesTitle }}</span>
                    }
                  }
                  @if (item.scriptureReference) {
                    @if (item.seriesTitle) {
                      <span class="kicker-sep" aria-hidden="true">&middot;</span>
                    }
                    <span class="kicker-scripture">{{ item.scriptureReference }}</span>
                  }
                  <span class="kicker-sep" aria-hidden="true">&middot;</span>
                  <span class="kicker-date">{{ formatDate(item.preachedOn) }}</span>
                </div>

                <h1 id="sermon-detail-title" class="theater-title">{{ item.title }}</h1>

                <p class="theater-meta">
                  <strong class="meta-speaker">{{ item.speakerName }}</strong>
                  @if (shouldShowSpeakerRole(item.speakerName, item.speakerRole)) {
                    <span aria-hidden="true">&middot;</span>
                    <span>{{ item.speakerRole }}</span>
                  }
                  @if (formatDuration(item.durationSeconds); as dur) {
                    <span aria-hidden="true">&middot;</span>
                    <span>{{ dur }}</span>
                  }
                  <span aria-hidden="true">&middot;</span>
                  <span>{{ item.viewCount }} visualizaciones</span>
                </p>
              </div>

              <div class="theater-actions">
                <button type="button" class="btn btn-secondary btn-sm" (click)="copyShareLink()">
                  {{ copied() ? 'Enlace copiado' : 'Compartir' }}
                </button>
                @if (item.videoUrl) {
                  <a
                    class="btn btn-primary btn-sm"
                    [href]="item.videoUrl"
                    target="_blank"
                    rel="noopener noreferrer">
                    Abrir video original
                  </a>
                }
              </div>
            </header>
          </div>
        </section>

        @if (item.summary || item.tags.length > 0 || (enableSermonStudyNotes && (item.keyQuote || item.notesMarkdown || item.studyGuideUrl))) {
          <section class="study-section">
            <div class="public-container study-stack">
              @if (item.summary || item.tags.length > 0) {
                <div class="summary-block">
                  @if (item.summary) {
                    <span class="public-eyebrow">ACERCA DE ESTE MENSAJE</span>
                    <p class="summary-text">{{ item.summary }}</p>
                  }

                  @if (item.tags.length > 0) {
                    <div class="tags-row" aria-label="Temas del sermón">
                      @for (tag of item.tags; track tag) {
                        <a
                          class="tag-link font-heading"
                          [routerLink]="['/sermones']"
                          [queryParams]="{ tag }">
                          #{{ tag }}
                        </a>
                      }
                    </div>
                  }
                </div>
              }

              @if (enableSermonStudyNotes) {
                <app-sermon-notes-viewer
                  [keyQuote]="item.keyQuote"
                  [notesMarkdown]="item.notesMarkdown"
                  [studyGuideUrl]="item.studyGuideUrl" />
              }
            </div>
          </section>
        }

        @if (item.relatedSermons.length > 0) {
          <section class="public-section public-section-tinted" aria-labelledby="related-heading">
            <div class="public-container stack-lg">
              <div class="public-section-header">
                <span class="public-eyebrow">CONTINÚA ESTUDIANDO</span>
                <h2 id="related-heading" class="public-heading">Sermones relacionados</h2>
              </div>

              <div class="related-grid">
                @for (rel of item.relatedSermons; track rel.id) {
                  <app-sermon-card [sermon]="rel" />
                }
              </div>
            </div>
          </section>
        }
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

    .detail-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .detail-error-wrap {
      max-width: var(--public-container-max);
      width: 100%;
      margin: var(--space-4) auto 0;
      padding-inline: var(--public-section-x);
    }

    .theater-stage {
      background-color: var(--surface-card);
      color: var(--text-primary);
      padding: clamp(1rem, 2vw, 1.5rem) var(--public-section-x) clamp(1.75rem, 3vw, 2.5rem);
    }

    .theater-stack {
      max-width: 1060px;
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .stage-skeleton {
      aspect-ratio: 16 / 9;
      max-height: 620px;
      border-radius: var(--radius-xl);
      background: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      display: grid;
      place-items: center;
    }

    .breadcrumb {
      width: 100%;
    }

    .breadcrumb-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-1) var(--space-2);
      font-family: var(--font-heading);
      font-size: 1rem;
      line-height: 1.4;
    }

    .breadcrumb-item {
      display: inline-flex;
      align-items: center;
      min-width: 0;
    }

    .breadcrumb-link {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      min-height: 36px;
      padding-block: var(--space-1);
      color: var(--accent-link);
      font-weight: 600;
      text-decoration: none;
      border-radius: var(--radius-sm);
      transition: color var(--transition-fast);
    }

    .breadcrumb-link:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .breadcrumb-back-icon {
      width: 1.125rem;
      height: 1.125rem;
      flex-shrink: 0;
      transition: transform var(--transition-fast);
    }

    .breadcrumb-back:hover .breadcrumb-back-icon {
      transform: translateX(-2px);
    }

    .breadcrumb-sep {
      display: inline-flex;
      align-items: center;
      color: var(--border-strong);
      flex-shrink: 0;
    }

    .breadcrumb-sep svg {
      width: 1.05rem;
      height: 1.05rem;
    }

    .breadcrumb-current {
      flex: 1 1 auto;
      min-width: 0;
    }

    .breadcrumb-current-text {
      display: block;
      color: var(--text-secondary);
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    @media (prefers-reduced-motion: reduce) {
      .breadcrumb-back-icon {
        transition: none;
      }

      .breadcrumb-back:hover .breadcrumb-back-icon {
        transform: none;
      }
    }

    .theater-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-6);
      flex-wrap: wrap;
    }

    .theater-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      max-width: 780px;
    }

    .theater-kicker {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-family: var(--font-heading);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .kicker-series {
      color: var(--accent-eyebrow);
      text-decoration: none;
    }

    .kicker-series:hover {
      text-decoration: underline;
    }

    .kicker-scripture {
      color: var(--accent-gold-text);
    }

    .kicker-sep {
      color: var(--border-strong);
    }

    .kicker-date {
      color: var(--text-secondary);
    }

    .theater-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.65rem, 3vw, 2.45rem);
      font-weight: 700;
      line-height: 1.12;
      letter-spacing: var(--tracking-display);
      color: var(--text-heading);
      text-wrap: balance;
    }

    .theater-meta {
      margin: 0;
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-size: 0.88rem;
      color: var(--text-secondary);
    }

    .meta-speaker {
      font-weight: 600;
      color: var(--text-heading);
    }

    .theater-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .study-section {
      background-color: var(--surface-card);
      padding: 0 var(--public-section-x) clamp(2.5rem, 4.5vw, 3.75rem);
    }

    .study-stack {
      max-width: 1060px;
      border-top: 1px solid var(--border-subtle);
      padding-top: clamp(1.5rem, 3vw, 2.25rem);
      display: flex;
      flex-direction: column;
      gap: clamp(2rem, 3.5vw, 3rem);
    }

    .summary-block {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .summary-text {
      margin: 0;
      font-size: clamp(1.02rem, 1.3vw, 1.15rem);
      line-height: 1.75;
      color: var(--text-secondary);
    }

    .tags-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      padding-top: var(--space-2);
    }

    .tag-link {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--accent-link);
      text-decoration: none;
      transition: color var(--transition-fast);
    }

    .tag-link:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
    }

    .related-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(2rem, 3vw, 2.5rem) var(--space-6);
    }

    @media (max-width: 1024px) {
      .related-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .related-grid {
        grid-template-columns: 1fr;
        gap: var(--space-6);
      }
    }
  `]
})
export class SermonDetailPageComponent implements OnInit {
  private readonly api = inject(PublicSermonsApiService);
  private readonly publicBroadcastActive = inject(PublicBroadcastActiveService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly titleService = inject(Title);
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly enableSermonStudyNotes = MEDIA_FEATURE_FLAGS.enableSermonStudyNotes;
  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;
  protected readonly hasLiveNow = signal(false);
  protected readonly navItems = computed(() => buildPublicNavbarItems(this.hasLiveNow()));
  protected readonly liveAnnouncement = computed(() => buildLiveAnnouncement(this.hasLiveNow()));

  protected readonly navActions = computed(() =>
    buildPublicNavbarActions(this.authService.isAuthenticated())
  );

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly sermon = signal<PublicSermonDetail | null>(null);
  protected readonly copied = signal(false);

  protected readonly formatDate = formatSermonDate;
  protected readonly formatDuration = formatSermonDuration;
  protected readonly shouldShowSpeakerRole = shouldDisplaySpeakerRole;

  ngOnInit(): void {
    this.publicBroadcastActive
      .getActive()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.hasLiveNow.set(Boolean(res.hasLiveNow)),
        error: () => this.hasLiveNow.set(false)
      });

    this.route.paramMap
      .pipe(
        map((params) => params.get('slug')),
        filter((slug): slug is string => Boolean(slug)),
        switchMap((slug) => {
          this.loading.set(true);
          this.error.set(null);
          return this.api.getBySlug(slug).pipe(
            catchError((err: unknown) => {
              this.sermon.set(null);
              this.loading.set(false);
              const status = err instanceof HttpErrorResponse ? err.status : (err as { status?: number } | null)?.status;
              if (status !== 404) {
                this.error.set('No se pudo cargar este sermón. Intenta nuevamente.');
              }
              return of(null);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((detail) => {
        if (!detail) {
          return;
        }
        this.sermon.set(detail);
        this.titleService.setTitle(formatAppTitle(detail.title));
        this.loading.set(false);
        this.api
          .recordView(detail.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            error: () => {
              // View counter is best-effort telemetry
            }
          });
      });
  }

  protected copyShareLink(): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }
    void navigator.clipboard.writeText(window.location.href).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    });
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.requestLogoutConfirmation();
    }
  }
}
