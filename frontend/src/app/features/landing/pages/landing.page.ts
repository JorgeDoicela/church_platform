import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import {
  buildHeroBadgeFromSchedules,
  buildScheduleSummary
} from '../../../shared/schedules/public-schedule.utils';
import { PublicSchedulesService } from '../../../shared/schedules/public-schedules.service';
import { PublicEventsService } from '../../../shared/events/public-events.service';
import { mapPublicEventToLandingItem } from '../../../shared/events/public-event.utils';
import { PublicBroadcastActiveService } from '../../../shared/broadcasts/public-broadcast-active.service';
import {
  IBSS_NAVBAR_BRAND,
  NavbarBrand,
  NavbarUserMenuItem,
  PUBLIC_USER_MENU_ITEMS,
  TopNavbarComponent,
  buildLiveAnnouncement,
  buildPublicNavbarActions,
  buildPublicNavbarItems,
  toNavbarUser
} from '../../../shared/components/top-navbar';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { PublicFooterComponent } from '../../../shared/components/public-footer/public-footer.component';
import { EventsGridComponent } from '../components/events-grid.component';
import { FeaturedSermonCardComponent } from '../components/featured-sermon-card.component';
import { InvolvementCardsComponent } from '../components/involvement-cards.component';
import { LandingHeroComponent } from '../components/landing-hero.component';
import { QuoteBannerComponent } from '../components/quote-banner.component';
import { RecentSermonsGridComponent } from '../components/recent-sermons-grid.component';
import { VisitSectionComponent } from '../components/visit-section.component';
import { DEFAULT_LANDING_CONTENT } from '../data/landing.content';
import { SermonItem } from '../models/landing.models';

interface PublicSermonSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly speakerName: string;
  readonly speakerRole: string;
  readonly preachedOn: string;
  readonly scriptureReference: string;
  readonly seriesTitle: string | null;
  readonly videoEmbedUrl: string | null;
  readonly thumbnailUrl: string | null;
  readonly durationSeconds: number | null;
}

interface PublicFeaturedSermonsPayload {
  readonly featured: PublicSermonSummary | null;
  readonly recent: readonly PublicSermonSummary[];
}

interface PublicBroadcastSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly speakerName: string;
  readonly seriesName: string;
  readonly scriptureReference: string;
  readonly thumbnailUrl: string | null;
  readonly endedAtUtc: string | null;
  readonly actualStartUtc: string | null;
}

interface PublicArchivePayload {
  readonly items: readonly PublicBroadcastSummary[];
}

interface PublicFeaturedQuotePayload {
  readonly id: string;
  readonly heading: string;
  readonly quoteText: string;
  readonly attribution: string;
  readonly updatedAtUtc: string;
}

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [
    TopNavbarComponent,
    LandingHeroComponent,
    InvolvementCardsComponent,
    FeaturedSermonCardComponent,
    EventsGridComponent,
    QuoteBannerComponent,
    RecentSermonsGridComponent,
    VisitSectionComponent,
    PublicFooterComponent,
    EmptyStateComponent,
    LoaderComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .sermon-stage-skeleton {
      width: 100%;
      max-width: 1280px;
      margin-inline: auto;
      aspect-ratio: 16 / 9;
      min-height: 360px;
      border-radius: var(--radius-xl);
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      display: grid;
      place-items: center;
    }
  `],
  template: `
    <app-top-navbar
      [brand]="navbarBrand()"
      [items]="navItems()"
      [actions]="navActions()"
      [announcement]="liveAnnouncement()"
      [user]="navbarUser()"
      [userMenuItems]="userMenuItems"
      behavior="smart-hide"
      variant="glass"
      alignment="grouped"
      [elevatedOnScroll]="true"
      [scrollSpy]="true"
      [revealOnTopHover]="true"
      maxWidth="var(--public-navbar-max)"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()"
      (userMenuSelected)="onUserMenuSelected($event)">
    </app-top-navbar>

    <main>
      <app-landing-hero [hero]="content().hero" />

      <section id="ultimo-sermon" class="public-section public-section-tinted" aria-labelledby="featured-sermon-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <span class="public-eyebrow">{{ content().featuredSermonEyebrow }}</span>
            <h2 id="featured-sermon-heading" class="public-heading">{{ content().featuredSermonHeading }}</h2>
          </div>
          @if (sermonsLoading()) {
            <div class="sermon-stage-skeleton" aria-busy="true">
              <app-loader mode="block" size="md" label="Cargando prédica destacada..." />
            </div>
          } @else if (content().featuredSermon; as featured) {
            <app-featured-sermon-card [sermon]="featured" />
          } @else {
            <app-empty-state
              title="Aún no hay predicaciones publicadas"
              description="Muy pronto encontrarás aquí nuestros sermones dominicales y estudios bíblicos." />
          }
        </div>
      </section>

      @if (!sermonsLoading() && content().recentSermons.length > 0) {
        <section id="sermones" class="public-section public-section-white" aria-labelledby="recent-heading">
          <div class="public-container stack-lg">
            <div class="public-section-header">
              <span class="public-eyebrow">ENSEÑANZA BÍBLICA</span>
              <h2 id="recent-heading" class="public-heading">Nuestros sermones recientes</h2>
            </div>
            <app-recent-sermons-grid [sermons]="content().recentSermons" />
          </div>
        </section>
      }

      <app-quote-banner
        [heading]="content().quoteHeading"
        [quoteText]="content().quoteText"
        [attribution]="content().quoteAttribution"
        [cards]="content().quoteCards" />

      <section id="involucrate" class="public-section public-section-white" aria-labelledby="involvement-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <h2 id="involvement-heading" class="public-heading">{{ content().involvementTitle }}</h2>
            <p class="public-subtitle">{{ content().involvementSubtitle }}</p>
          </div>
          <app-involvement-cards [cards]="content().involvementCards" />
        </div>
      </section>

      @if (!eventsLoading() && content().events.length > 0) {
        <section id="eventos" class="public-section public-section-tinted" aria-labelledby="events-heading">
          <div class="public-container stack-lg">
            <div class="public-section-header">
              <span class="public-eyebrow">{{ content().eventsEyebrow }}</span>
              <h2 id="events-heading" class="public-heading">{{ content().eventsHeading }}</h2>
            </div>
            <app-events-grid [events]="content().events" />
          </div>
        </section>
      }

      <section
        id="visitanos"
        class="public-section"
        [class.public-section-white]="!eventsLoading() && content().events.length > 0"
        [class.public-section-tinted]="eventsLoading() || content().events.length === 0"
        aria-labelledby="visit-heading">
        <div class="public-container-wide">
          <app-visit-section [info]="content().visitInfo" />
        </div>
      </section>
    </main>

    <app-public-footer
      [churchShortName]="content().churchShortName"
      [churchName]="content().churchFullName"
      [theme]="themeService.theme()" />
  `
})
export class LandingPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly publicBroadcastActive = inject(PublicBroadcastActiveService);
  private readonly publicSchedulesService = inject(PublicSchedulesService);
  private readonly publicEventsService = inject(PublicEventsService);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  protected readonly content = signal(DEFAULT_LANDING_CONTENT);
  protected readonly hasLiveNow = signal(false);
  protected readonly sermonsLoading = signal(true);
  protected readonly eventsLoading = signal(true);

  ngOnInit(): void {
    this.publicBroadcastActive
      .getActive()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.hasLiveNow.set(Boolean(res.hasLiveNow)),
        error: () => this.hasLiveNow.set(false)
      });

    this.publicEventsService
      .listUpcoming(6)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (events) => {
          this.content.update((current) => ({
            ...current,
            events: events.map(mapPublicEventToLandingItem)
          }));
          this.eventsLoading.set(false);
        },
        error: () => {
          this.eventsLoading.set(false);
        }
      });

    this.publicSchedulesService
      .listPublic()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (schedules) => {
        if (schedules.length === 0) {
          return;
        }
        this.content.update((current) => {
          const heroSlides = current.heroSlides.map((slide, index) =>
            index === 0
              ? { ...slide, badge: buildHeroBadgeFromSchedules(schedules, slide.badge) }
              : slide
          );
          return {
            ...current,
            heroSlides,
            visitInfo: {
              ...current.visitInfo,
              scheduleSummary: buildScheduleSummary(schedules, current.visitInfo.scheduleSummary)
            }
          };
        });
      },
      error: () => {
        // Keep default fallback content if schedules API is unavailable
      }
    });

    this.http
      .get<PublicFeaturedQuotePayload | null>(`${environment.apiBaseUrl}/public/featured-quote`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (quote) => {
          if (!quote || !quote.quoteText) {
            return;
          }
          this.content.update((current) => ({
            ...current,
            quoteHeading: quote.heading || current.quoteHeading,
            quoteText: quote.quoteText,
            quoteAttribution: quote.attribution || current.quoteAttribution
          }));
        },
        error: () => {
          // Mantiene la frase por defecto si el endpoint no esta disponible
        }
      });

    this.http
      .get<PublicFeaturedSermonsPayload>(`${environment.apiBaseUrl}/public/sermons/featured?recentCount=9`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res.featured || (res.recent && res.recent.length > 0)) {
            const featured = res.featured
              ? this.mapSermonToCard(res.featured)
              : this.mapSermonToCard(res.recent[0]);
            const recentSource = res.featured ? (res.recent ?? []) : (res.recent ?? []).slice(1);
            this.content.update((current) => ({
              ...current,
              featuredSermon: featured,
              recentSermons: recentSource.map((s) => this.mapSermonToCard(s))
            }));
            this.sermonsLoading.set(false);
            return;
          }
          this.loadBroadcastArchiveFallback();
        },
        error: () => this.loadBroadcastArchiveFallback()
      });
  }

  private loadBroadcastArchiveFallback(): void {
    this.http
      .get<PublicArchivePayload>(`${environment.apiBaseUrl}/public/broadcasts/archive?page=1&pageSize=10`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (!res.items || res.items.length === 0) {
            this.content.update((current) => ({
              ...current,
              featuredSermon: null,
              recentSermons: []
            }));
            this.sermonsLoading.set(false);
            return;
          }
          const mapped = res.items.map((item) => this.mapBroadcastToSermon(item));
          const [first, ...rest] = mapped;
          this.content.update((current) => ({
            ...current,
            featuredSermon: first,
            recentSermons: rest
          }));
          this.sermonsLoading.set(false);
        },
        error: () => {
          this.content.update((current) => ({
            ...current,
            featuredSermon: null,
            recentSermons: []
          }));
          this.sermonsLoading.set(false);
        }
      });
  }

  private mapSermonToCard(item: PublicSermonSummary): SermonItem {
    const parts = item.preachedOn.split('-').map((n) => Number(n));
    const dateLabel =
      parts.length === 3 && !parts.some((n) => Number.isNaN(n))
        ? new Intl.DateTimeFormat('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
            .format(new Date(parts[0], parts[1] - 1, parts[2]))
        : 'Reciente';

    const durationLabel =
      item.durationSeconds && item.durationSeconds > 0
        ? `${Math.round(item.durationSeconds / 60)} min`
        : undefined;

    return {
      id: item.id,
      slug: item.slug,
      seriesTag: item.seriesTitle ? item.seriesTitle.toUpperCase() : 'ÚLTIMA PREDICACIÓN',
      title: item.title,
      excerpt: item.summary || 'Escucha y estudia este sermón en nuestra biblioteca de predicaciones.',
      preacher: item.speakerName?.trim() || 'IBSS',
      preacherRole: item.speakerRole || 'Pastor',
      dateLabel,
      scriptureRef: item.scriptureReference || 'Enseñanza bíblica',
      durationLabel,
      videoEmbedUrl: item.videoEmbedUrl,
      imageUrl: item.thumbnailUrl || '/images/landing/community/15-biblia-pulpito-coliseo.webp',
      imageAlt: item.title
    };
  }

  private mapBroadcastToSermon(item: PublicBroadcastSummary): SermonItem {
    const rawDate = item.endedAtUtc ?? item.actualStartUtc;
    const dateLabel = rawDate
      ? new Intl.DateTimeFormat('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
          .format(new Date(rawDate))
      : 'Reciente';

    return {
      id: item.slug,
      seriesTag: item.seriesName ? item.seriesName.toUpperCase() : 'TRANSMISIÓN',
      title: item.title,
      excerpt: item.description || 'Mira la transmisión completa de este servicio en nuestra sección En vivo.',
      preacher: item.speakerName?.trim() || 'IBSS',
      preacherRole: 'Pastor',
      dateLabel,
      scriptureRef: item.scriptureReference || 'Enseñanza bíblica',
      imageUrl: item.thumbnailUrl || '/images/landing/community/15-biblia-pulpito-coliseo.webp',
      imageAlt: item.title
    };
  }

  protected readonly navbarBrand = computed<NavbarBrand>(() => ({
    ...IBSS_NAVBAR_BRAND,
    fullName: this.content().churchFullName
  }));

  protected readonly navItems = computed(() => buildPublicNavbarItems(this.hasLiveNow()));

  protected readonly liveAnnouncement = computed(() =>
    buildLiveAnnouncement(this.hasLiveNow())
  );

  protected readonly navActions = computed(() =>
    buildPublicNavbarActions(this.authService.isAuthenticated())
  );

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.requestLogoutConfirmation();
    }
  }
}
