import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnDestroy, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { MEDIA_FEATURE_FLAGS } from '../../../core/config/feature-flags';
import { ThemeService } from '../../../core/services/theme.service';
import { PublicBroadcastActiveService } from '../../../shared/broadcasts/public-broadcast-active.service';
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
import { BroadcastArchiveGridComponent } from '../components/broadcast-archive-grid.component';
import { LiveChannelCardItem, LiveChannelsGridComponent } from '../components/live-channels-grid.component';
import { LiveCountdownComponent } from '../components/live-countdown.component';
import { LiveEngagementPanelComponent } from '../components/live-engagement-panel.component';
import { LiveOfflineHeroComponent } from '../components/live-offline-hero.component';
import { LivePlayerComponent } from '../components/live-player.component';
import { LivePlatform, PublicBroadcast, PublicLiveChannel } from '../models/live.models';
import { LiveTelemetryService } from '../services/live-telemetry.service';
import { PublicBroadcastApiService } from '../services/public-broadcast-api.service';

@Component({
  selector: 'app-live-watch-page',
  standalone: true,
  imports: [
    TopNavbarComponent,
    PublicFooterComponent,
    LoaderComponent,
    ErrorBannerComponent,
    LivePlayerComponent,
    LiveCountdownComponent,
    LiveEngagementPanelComponent,
    LiveOfflineHeroComponent,
    LiveChannelsGridComponent,
    BroadcastArchiveGridComponent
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

    <main class="live-main">
      @if (error()) {
        <div class="live-error-wrap">
          <app-error-banner [message]="error()" />
        </div>
      }

      @if (loading()) {
        <section class="theater-stage theater-loading" aria-busy="true">
          <div class="theater-container">
            <div class="stage-skeleton">
              <app-loader mode="block" size="md" tone="brand" label="Cargando transmisión..." />
            </div>
          </div>
        </section>
      } @else if (featuredBroadcast(); as current) {
        @if (current.status === 'Scheduled' && current.platformLinks.length === 0) {
          <app-live-countdown
            [broadcast]="current"
            (shareClicked)="onShareClicked(current.id)" />
        } @else {
          <section class="theater-stage" aria-labelledby="live-broadcast-title">
            <div class="theater-container">
              <header class="theater-info">
                <div class="theater-kicker">
                  @if (current.status === 'Live') {
                    <span class="live-label">EN VIVO</span>
                  } @else if (current.status === 'Scheduled') {
                    @if (scheduledDateLabel(); as label) {
                      <span class="schedule-date">{{ label }}</span>
                    } @else {
                      <span class="status-tag">Próxima transmisión</span>
                    }
                  } @else {
                    <span class="status-tag">Replay</span>
                  }
                </div>

                @if (scheduledCountdown(); as cd) {
                  <div class="countdown-grid" aria-label="Cuenta regresiva para el inicio de la transmisión">
                    <div class="timer-cell">
                      <span class="timer-num">{{ cd.days }}</span>
                      <span class="timer-unit">Días</span>
                    </div>
                    <div class="timer-cell">
                      <span class="timer-num">{{ cd.hours }}</span>
                      <span class="timer-unit">Horas</span>
                    </div>
                    <div class="timer-cell">
                      <span class="timer-num">{{ cd.minutes }}</span>
                      <span class="timer-unit">Min</span>
                    </div>
                    <div class="timer-cell">
                      <span class="timer-num">{{ cd.seconds }}</span>
                      <span class="timer-unit">Seg</span>
                    </div>
                  </div>
                }

                <h1 id="live-broadcast-title" class="theater-title">{{ current.title }}</h1>
              </header>

              <app-live-player
                [broadcast]="current"
                [startSeconds]="seekSeconds()"
                (platformChanged)="onPlatformChanged(current.id, $event)"
                (externalOpened)="onExternalOpened(current.id, $event)" />
            </div>
          </section>

          @if (enableBroadcastNotesAndChapters || (enableLivePrayerRequests && current.prayerRequestsEnabled)) {
            <section class="engagement-section public-section-tinted">
              <div class="public-container">
                <app-live-engagement-panel
                  [broadcast]="current"
                  (chapterSelected)="seekSeconds.set($event)"
                  (ctaClicked)="onCtaClicked(current.id)" />
              </div>
            </section>
          }

          @if (resolvedChannels().length > 0) {
            <section class="live-channels-section public-section-tinted" aria-label="Otros canales para ver el culto en vivo">
              <div class="public-container">
                <app-live-channels-grid [channels]="resolvedChannels()" />
              </div>
            </section>
          }
        }
      } @else if (nextScheduled(); as upcoming) {
        <app-live-countdown
          [broadcast]="upcoming"
          (shareClicked)="onShareClicked(upcoming.id)" />

        @if (channels().length > 0) {
          <section class="live-channels-section public-section-tinted" aria-label="Canales oficiales de transmisión">
            <div class="public-container">
              <app-live-channels-grid [channels]="channels()" />
            </div>
          </section>
        }
      } @else {
        <app-live-offline-hero [channels]="channels()" />
      }

      @if (enableBroadcastArchiveGrid) {
        <section class="live-archive-section public-section-white">
          <div class="public-container">
            <app-broadcast-archive-grid
              [items]="archiveItems()"
              [searchTerm]="searchTerm()"
              (searchChanged)="onSearchArchive($event)" />
          </div>
        </section>
      }
    </main>

    <app-public-footer [theme]="themeService.theme()" />
  `,
  styles: [`
    :host { display: flex; flex-direction: column; min-height: 100vh; }
    .live-main { flex: 1; display: flex; flex-direction: column; }

    .live-error-wrap {
      max-width: var(--public-container-max);
      width: 100%;
      margin: var(--space-4) auto 0;
      padding-inline: var(--public-section-x);
    }

    .theater-stage {
      background-color: var(--surface-card);
      color: var(--text-primary);
      padding: clamp(1.5rem, 3vw, 2.25rem) var(--public-section-x) clamp(1.75rem, 3vw, 2.5rem);
    }

    .theater-container {
      width: 100%;
      max-width: 1020px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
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

    .theater-info {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: var(--space-2);
    }

    .theater-kicker {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font: 700 .74rem/1 var(--font-heading);
      letter-spacing: .12em;
      text-transform: uppercase;
    }

    .live-label { color: var(--status-live); }
    .status-tag { color: var(--accent-gold-text); }
    .kicker-sep { color: var(--border-strong); }
    .schedule-date { color: var(--accent-gold-text); }

    .theater-title {
      margin: 0;
      font: 700 clamp(1.75rem, 3.2vw, 2.65rem)/1.12 var(--font-heading);
      letter-spacing: -0.028em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .countdown-grid {
      width: 100%;
      max-width: 500px;
      margin-top: var(--space-3);
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      padding-block: var(--space-1);
    }

    .timer-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-inline: var(--space-2);
    }

    .timer-cell + .timer-cell {
      border-left: 1px solid var(--border-subtle);
    }

    .timer-num {
      font-family: var(--font-heading);
      font-size: clamp(1.55rem, 2.8vw, 2.25rem);
      font-weight: 700;
      line-height: 1;
      letter-spacing: -0.02em;
      color: var(--text-heading);
      font-variant-numeric: tabular-nums;
    }

    .timer-unit {
      font-family: var(--font-heading);
      font-size: 0.66rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    .engagement-section {
      padding: clamp(2.5rem, 4.5vw, 3.5rem) var(--public-section-x);
    }

    .live-channels-section {
      padding: clamp(2.5rem, 4.5vw, 3.75rem) var(--public-section-x);
    }

    .live-archive-section {
      padding: var(--public-section-y) var(--public-section-x);
    }
  `]
})
export class LiveWatchPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly api = inject(PublicBroadcastApiService);
  private readonly telemetry = inject(LiveTelemetryService);
  private readonly publicBroadcastActive = inject(PublicBroadcastActiveService);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  private readonly nowMs = signal(Date.now());
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly selectedBroadcast = signal<PublicBroadcast | null>(null);
  protected readonly activeLive = signal<PublicBroadcast | null>(null);
  protected readonly cachedActiveLiveId = signal<string | null>(null);
  protected readonly nextScheduled = signal<PublicBroadcast | null>(null);
  protected readonly archiveItems = signal<readonly PublicBroadcast[]>([]);
  protected readonly channels = signal<readonly PublicLiveChannel[]>([]);
  protected readonly searchTerm = signal('');
  protected readonly seekSeconds = signal<number | null>(null);

  protected readonly featuredBroadcast = computed<PublicBroadcast | null>(() =>
    this.selectedBroadcast() ?? this.activeLive() ?? this.nextScheduled()
  );

  protected readonly scheduledDateLabel = computed<string | null>(() => {
    const current = this.featuredBroadcast();
    if (!current || current.status !== 'Scheduled' || !current.scheduledStartUtc) {
      return null;
    }

    const d = new Date(current.scheduledStartUtc);
    if (Number.isNaN(d.getTime())) {
      return null;
    }

    const weekday = d.toLocaleDateString('es-EC', { weekday: 'long' }).toUpperCase();
    const day = d.getDate();
    const month = d.toLocaleDateString('es-EC', { month: 'short' }).replace('.', '').toUpperCase();
    const rawHours = d.getHours();
    const period = rawHours >= 12 ? 'PM' : 'AM';
    const hour12 = rawHours % 12 || 12;
    const minutes = String(d.getMinutes()).padStart(2, '0');

    return `${weekday} ${day} ${month} · ${hour12}:${minutes} ${period}`;
  });

  protected readonly scheduledCountdown = computed(() => {
    const current = this.featuredBroadcast();
    if (!current || current.status !== 'Scheduled' || !current.scheduledStartUtc) {
      return null;
    }

    const targetMs = new Date(current.scheduledStartUtc).getTime();
    if (Number.isNaN(targetMs)) {
      return null;
    }

    const totalSeconds = Math.max(0, Math.floor((targetMs - this.nowMs()) / 1000));
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n: number) => String(n).padStart(2, '0');

    return {
      days: pad(days),
      hours: pad(hours),
      minutes: pad(minutes),
      seconds: pad(seconds)
    };
  });

  protected readonly resolvedChannels = computed<readonly LiveChannelCardItem[]>(() => {
    const base = this.channels();
    const current = this.featuredBroadcast();
    if (!current || current.platformLinks.length === 0) {
      return base;
    }

    const linkByPlatform = new Map<LivePlatform, string>();
    for (const link of current.platformLinks) {
      if (link.isActive && link.originalUrl) {
        linkByPlatform.set(link.platform, link.originalUrl);
      }
    }

    return base.map((ch) => ({
      ...ch,
      actionUrl: linkByPlatform.get(ch.platform) ?? ch.channelUrl
    }));
  });

  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly enableBroadcastNotesAndChapters = MEDIA_FEATURE_FLAGS.enableBroadcastNotesAndChapters;
  protected readonly enableBroadcastArchiveGrid = MEDIA_FEATURE_FLAGS.enableBroadcastArchiveGrid;
  protected readonly enableLivePrayerRequests = MEDIA_FEATURE_FLAGS.enableLivePrayerRequests;

  protected readonly navItems = computed(() =>
    buildPublicNavbarItems(Boolean(this.activeLive() ?? this.cachedActiveLiveId()))
  );

  protected readonly liveAnnouncement = computed(() => {
    const liveId = this.activeLive()?.id ?? this.cachedActiveLiveId();
    const currentId = this.featuredBroadcast()?.id ?? null;
    return buildLiveAnnouncement(Boolean(liveId) && liveId !== currentId);
  });

  protected readonly navActions = computed(() =>
    buildPublicNavbarActions(this.authService.isAuthenticated())
  );

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  private readonly destroyRef = inject(DestroyRef);
  private readonly archiveSearch$ = new Subject<string>();

  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.requestLogoutConfirmation();
    }
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      const timerId = setInterval(() => this.nowMs.set(Date.now()), 1000);
      this.destroyRef.onDestroy(() => clearInterval(timerId));
    }

    this.publicBroadcastActive
      .getActive<{ readonly hasLiveNow: boolean; readonly activeLive?: { readonly id: string } | null }>()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.cachedActiveLiveId.set(res.hasLiveNow ? (res.activeLive?.id ?? 'live') : null),
        error: () => this.cachedActiveLiveId.set(null)
      });

    this.api
      .listChannels()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => this.channels.set(items),
        error: () => this.channels.set([])
      });

    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const slug = params.get('slug');
          this.loading.set(true);
          this.error.set(null);
          this.seekSeconds.set(null);

          if (slug) {
            return this.api.getBySlug(slug).pipe(
              catchError(() => {
                this.error.set('No encontramos la transmisión solicitada.');
                this.selectedBroadcast.set(null);
                this.loading.set(false);
                return of(null);
              })
            );
          }

          this.selectedBroadcast.set(null);
          return this.api.getActive().pipe(
            catchError(() => {
              this.error.set('No se pudo cargar la transmisión activa en este momento.');
              this.activeLive.set(null);
              this.nextScheduled.set(null);
              this.loading.set(false);
              return of(null);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        if (!result) {
          return;
        }

        if ('activeLive' in result) {
          this.activeLive.set(result.activeLive);
          this.nextScheduled.set(result.nextScheduled);
          this.loading.set(false);

          const target = result.activeLive ?? result.nextScheduled;
          if (target) {
            this.initTelemetryFor(target);
          }
        } else {
          this.selectedBroadcast.set(result);
          this.loading.set(false);
          this.initTelemetryFor(result);
        }
      });

    if (this.enableBroadcastArchiveGrid) {
      this.archiveSearch$
        .pipe(
          map((term) => term.trim()),
          debounceTime(250),
          startWith(''),
          distinctUntilChanged(),
          switchMap((term) =>
            this.api.listArchive({ search: term || undefined, page: 1, pageSize: 12 }).pipe(
              catchError(() => of({ items: [] as PublicBroadcast[] }))
            )
          ),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe((res) => this.archiveItems.set(res.items));
    }
  }

  ngOnDestroy(): void {
    this.telemetry.stopHeartbeat();
  }

  protected onSearchArchive(term: string): void {
    this.searchTerm.set(term);
    this.archiveSearch$.next(term);
  }

  protected onPlatformChanged(broadcastId: string, platform: LivePlatform): void {
    this.telemetry.updateActivePlatform(platform);
    this.telemetry.trackEvent(broadcastId, 'PlatformSwitch', platform);
  }

  protected onExternalOpened(broadcastId: string, platform: LivePlatform): void {
    this.telemetry.trackEvent(broadcastId, 'ExternalClick', platform);
  }

  protected onShareClicked(broadcastId: string): void {
    this.telemetry.trackEvent(broadcastId, 'Share');
  }

  protected onCtaClicked(broadcastId: string): void {
    this.telemetry.trackEvent(broadcastId, 'CtaClick');
  }

  private initTelemetryFor(broadcast: PublicBroadcast): void {
    const primaryPlatform = broadcast.platformLinks.find((l) => l.isPrimary)?.platform
      ?? broadcast.platformLinks[0]?.platform
      ?? null;
    this.telemetry.trackEvent(broadcast.id, 'PageView', primaryPlatform);
    if (broadcast.status === 'Live') {
      this.telemetry.startHeartbeat(broadcast.id, primaryPlatform);
    } else {
      this.telemetry.stopHeartbeat();
    }
  }
}
