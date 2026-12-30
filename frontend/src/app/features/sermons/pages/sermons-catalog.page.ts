import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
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
import { SermonCardComponent } from '../components/sermon-card.component';
import { SermonFeaturedBannerComponent } from '../components/sermon-featured-banner.component';
import { SermonFilterBarComponent } from '../components/sermon-filter-bar.component';
import { PublicSermonSeries, PublicSermonSummary } from '../models/sermons.models';
import { PublicSermonsApiService } from '../services/public-sermons-api.service';

@Component({
  selector: 'app-sermons-catalog-page',
  standalone: true,
  imports: [
    TopNavbarComponent,
    PublicFooterComponent,
    SermonCardComponent,
    SermonFeaturedBannerComponent,
    SermonFilterBarComponent,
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

    <main class="catalog-main">
      <section
        class="catalog-hero"
        [class.catalog-hero-compact]="showcaseSermons().length === 0"
        aria-labelledby="sermons-hero-heading">
        <header class="hero-header">
          <h1 id="sermons-hero-heading" class="hero-title">
            <span>Biblioteca de </span>
            <span class="hero-title-accent">Sermones</span>
          </h1>
          @if (showcaseSermons().length === 0) {
            <p class="hero-subtitle">
              Explora nuestras predicaciones por serie, libro bíblico o predicador.
            </p>
          }
        </header>

        @if (showcaseSermons().length > 0) {
          <app-sermon-featured-banner
            [sermons]="showcaseSermons()"
            (seriesSelected)="onBillboardSeriesSelected($event)" />
        }
      </section>

      <section id="catalog-body" class="catalog-body public-section-white" aria-labelledby="catalog-list-heading">
        <div class="public-container catalog-stack">
          <div class="catalog-controls">
            <div class="catalog-title-group">
              <span class="public-eyebrow">CATÁLOGO DE PREDICACIONES</span>
              <div class="catalog-heading-row">
                <h2 id="catalog-list-heading" class="catalog-heading">
                  @if (hasActiveFilters()) {
                    Resultados de búsqueda
                  } @else {
                    Todas las predicaciones
                  }
                </h2>
                @if (hasLoadedOnce() && loading()) {
                  <app-loader mode="inline" size="xs" tone="brand" label="Buscando..." />
                } @else if (hasActiveFilters()) {
                  <span class="catalog-result-count">
                    {{ totalCount() }} {{ totalCount() === 1 ? 'predicación' : 'predicaciones' }}
                  </span>
                }
              </div>
            </div>

            @if (seriesList().length > 0) {
              <div class="series-strip" role="group" aria-label="Filtrar por serie">
                <button
                  type="button"
                  class="series-pill"
                  [class.active]="!selectedSeries()"
                  (click)="selectSeries(null)">
                  <span>Todas</span>
                  <span class="pill-count">{{ allSermonsCount() }}</span>
                </button>

                @for (s of seriesList(); track s.id) {
                  <button
                    type="button"
                    class="series-pill"
                    [class.active]="selectedSeries() === s.slug"
                    (click)="selectSeries(s.slug)">
                    <span>{{ s.title }}</span>
                    <span class="pill-count">{{ s.publishedSermons }}</span>
                  </button>
                }
              </div>
            }

            <app-sermon-filter-bar
              [searchTerm]="searchTerm()"
              [selectedSpeaker]="selectedSpeaker()"
              [selectedBibleBook]="selectedBibleBook()"
              [selectedTag]="selectedTag()"
              [speakers]="speakers()"
              [bibleBooks]="bibleBooks()"
              [hasActiveFilters]="hasActiveFilters()"
              (searchTermChange)="onSearchInput($event)"
              (searchCleared)="clearSearch()"
              (speakerChange)="onSpeakerChange($event)"
              (bibleBookChange)="onBibleBookChange($event)"
              (submitted)="applyFilters()"
              (cleared)="clearFilters()"
              (tagCleared)="clearTag()" />
          </div>

          <app-error-banner [message]="error()" />

          <div class="catalog-results" [attr.aria-busy]="loading()">
            @if (!hasLoadedOnce() && loading()) {
              <app-loader mode="block" size="md" label="Cargando sermones..." />
            } @else if (sermons().length === 0) {
              <app-empty-state
                title="No encontramos sermones con esos criterios"
                description="Prueba limpiando los filtros o explorando todas las series disponibles.">
                @if (hasActiveFilters()) {
                  <button type="button" class="btn btn-primary btn-sm" (click)="clearFilters()">
                    Mostrar todos los sermones
                  </button>
                }
              </app-empty-state>
            } @else {
              <div class="sermons-grid">
                @for (sermon of sermons(); track sermon.id) {
                  <app-sermon-card [sermon]="sermon" />
                }
              </div>

              @if (totalPages() > 1) {
                <nav class="pagination" aria-label="Paginación de sermones">
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="page() <= 1"
                    (click)="goToPage(page() - 1)">
                    Anterior
                  </button>
                  <span class="pagination-info text-muted">
                    Página {{ page() }} de {{ totalPages() }}
                  </span>
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="page() >= totalPages()"
                    (click)="goToPage(page() + 1)">
                    Siguiente
                  </button>
                </nav>
              }
            }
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

    .catalog-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .catalog-hero {
      width: 100%;
      background: linear-gradient(180deg, var(--surface-card) 0%, var(--surface-canvas) 36%);
      color: var(--text-primary);
      padding: clamp(2rem, 4.2vh, 3.25rem) var(--public-section-x) clamp(2.25rem, 4.5vw, 3.5rem);
      display: flex;
      flex-direction: column;
      gap: clamp(2rem, 4vh, 3rem);
    }

    .catalog-hero-compact {
      padding-bottom: clamp(2.25rem, 4.5vw, 3.25rem);
    }

    .hero-header {
      width: 100%;
      max-width: 820px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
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

    .hero-subtitle {
      margin: 0.35rem 0 0;
      max-width: 54ch;
      font-size: clamp(0.94rem, 1.12vw, 1.04rem);
      line-height: 1.6;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    .catalog-body {
      flex: 1;
      padding: var(--public-section-y) var(--public-section-x);
    }

    .catalog-stack {
      display: flex;
      flex-direction: column;
      gap: clamp(2rem, 3.5vw, 3rem);
    }

    .catalog-controls {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .catalog-title-group {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .catalog-heading-row {
      display: flex;
      align-items: baseline;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .catalog-heading {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.5rem, 2.4vw, 2.05rem);
      font-weight: 700;
      line-height: var(--leading-heading);
      letter-spacing: var(--tracking-heading);
      color: var(--text-heading);
    }

    .catalog-result-count {
      font-size: 0.9rem;
      color: var(--text-secondary);
    }

    .series-strip {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .series-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.48rem 1.05rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-card);
      color: var(--text-primary);
      font-family: var(--font-heading);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast);
    }

    .series-pill:hover {
      border-color: var(--accent-primary);
      color: var(--accent-primary);
    }

    .series-pill.active {
      background-color: var(--accent-primary);
      border-color: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    .pill-count {
      font-size: 0.72rem;
      opacity: 0.72;
    }

    .catalog-results {
      min-height: 360px;
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .sermons-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(2rem, 3vw, 2.75rem) var(--space-6);
    }

    .pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-4);
      padding-top: var(--space-4);
    }

    .pagination-info {
      font-size: 0.85rem;
    }

    @media (max-width: 1024px) {
      .catalog-results {
      min-height: 360px;
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .sermons-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .catalog-results {
      min-height: 360px;
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .sermons-grid {
        grid-template-columns: 1fr;
        gap: var(--space-6);
      }
    }
  `]
})
export class SermonsCatalogPageComponent implements OnInit {
  private readonly api = inject(PublicSermonsApiService);
  private readonly publicBroadcastActive = inject(PublicBroadcastActiveService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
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
  protected readonly hasLoadedOnce = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly sermons = signal<readonly PublicSermonSummary[]>([]);
  protected readonly showcaseSermons = signal<readonly PublicSermonSummary[]>([]);
  protected readonly seriesList = signal<readonly PublicSermonSeries[]>([]);
  protected readonly speakers = signal<readonly string[]>([]);
  protected readonly bibleBooks = signal<readonly string[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly unfilteredTotalCount = signal<number | null>(null);
  protected readonly page = signal(1);
  protected readonly pageSize = 12;

  protected readonly selectedSeries = signal<string | null>(null);
  protected readonly selectedSpeaker = signal('');
  protected readonly selectedBibleBook = signal('');
  protected readonly selectedTag = signal<string | null>(null);
  protected readonly searchTerm = signal('');
  protected readonly appliedSearch = signal('');

  private readonly destroyRef = inject(DestroyRef);
  private readonly catalogTrigger$ = new Subject<void>();
  private readonly searchInput$ = new Subject<string>();

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize)));
  protected readonly hasActiveFilters = computed(
    () =>
      Boolean(this.selectedSeries()) ||
      Boolean(this.selectedSpeaker()) ||
      Boolean(this.selectedBibleBook()) ||
      Boolean(this.selectedTag()) ||
      Boolean(this.appliedSearch())
  );
  protected readonly allSermonsCount = computed(() => this.unfilteredTotalCount() ?? this.totalCount());

  ngOnInit(): void {
    this.publicBroadcastActive
      .getActive()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.hasLiveNow.set(Boolean(res.hasLiveNow)),
        error: () => this.hasLiveNow.set(false)
      });

    this.searchInput$
      .pipe(
        debounceTime(280),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((term) => {
        if (term === this.appliedSearch()) {
          return;
        }
        this.appliedSearch.set(term);
        this.page.set(1);
        this.syncQueryAndLoad();
      });

    this.catalogTrigger$
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set(null);
          return this.api
            .listCatalog({
              series: this.selectedSeries(),
              speaker: this.selectedSpeaker() || null,
              bibleBook: this.selectedBibleBook() || null,
              tag: this.selectedTag(),
              search: this.appliedSearch() || null,
              page: this.page(),
              pageSize: this.pageSize
            })
            .pipe(
              catchError(() => {
                this.error.set('No se pudo cargar la biblioteca de sermones. Intenta nuevamente.');
                this.loading.set(false);
                return of(null);
              })
            );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        if (!res) {
          return;
        }
        this.sermons.set(res.items);
        this.totalCount.set(res.totalCount);
        if (!this.hasActiveFilters()) {
          this.unfilteredTotalCount.set(res.totalCount);
        }
        this.seriesList.set(res.series);
        this.speakers.set(res.speakers);
        this.bibleBooks.set(res.bibleBooks);
        this.hasLoadedOnce.set(true);
        this.loading.set(false);
      });

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((qp) => {
        const nextSeries = qp.get('series');
        const nextSpeaker = qp.get('speaker') ?? '';
        const nextBibleBook = qp.get('bibleBook') ?? '';
        const nextTag = qp.get('tag');
        const nextSearch = (qp.get('search') ?? '').trim();
        const parsedPage = Number(qp.get('page') ?? '1');
        const nextPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

        const changed =
          this.selectedSeries() !== nextSeries ||
          this.selectedSpeaker() !== nextSpeaker ||
          this.selectedBibleBook() !== nextBibleBook ||
          this.selectedTag() !== nextTag ||
          this.appliedSearch() !== nextSearch ||
          this.page() !== nextPage;

        if (!changed && !this.loading()) {
          return;
        }

        this.selectedSeries.set(nextSeries);
        this.selectedSpeaker.set(nextSpeaker);
        this.selectedBibleBook.set(nextBibleBook);
        this.selectedTag.set(nextTag);
        this.searchTerm.set(nextSearch);
        this.appliedSearch.set(nextSearch);
        this.page.set(nextPage);
        this.loadCatalog();
      });

    this.api.getFeatured(3).subscribe({
      next: (res) => {
        const list: PublicSermonSummary[] = [];
        const seen = new Set<string>();
        if (res.featured) {
          list.push(res.featured);
          seen.add(res.featured.id);
        }
        for (const item of res.recent ?? []) {
          if (!seen.has(item.id)) {
            list.push(item);
            seen.add(item.id);
          }
        }
        this.showcaseSermons.set(list.slice(0, 4));
      },
      error: () => this.showcaseSermons.set([])
    });
  }

  protected onBillboardSeriesSelected(slug: string): void {
    this.selectSeries(slug);
    if (typeof document !== 'undefined') {
      document.getElementById('catalog-body')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected selectSeries(slug: string | null): void {
    this.selectedSeries.set(slug);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected onSpeakerChange(value: string): void {
    this.selectedSpeaker.set(value);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected onBibleBookChange(value: string): void {
    this.selectedBibleBook.set(value);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected selectTag(tag: string): void {
    this.selectedTag.set(tag);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected clearTag(): void {
    this.selectedTag.set(null);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected onSearchInput(value: string): void {
    this.searchTerm.set(value);
    this.searchInput$.next(value);
  }

  protected clearSearch(): void {
    this.searchTerm.set('');
    this.searchInput$.next('');
    if (this.appliedSearch()) {
      this.appliedSearch.set('');
      this.page.set(1);
      this.syncQueryAndLoad();
    }
  }

  protected applyFilters(): void {
    const nextSearch = this.searchTerm().trim();
    this.appliedSearch.set(nextSearch);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected clearFilters(): void {
    this.selectedSeries.set(null);
    this.selectedSpeaker.set('');
    this.selectedBibleBook.set('');
    this.selectedTag.set(null);
    this.searchTerm.set('');
    this.appliedSearch.set('');
    this.searchInput$.next('');
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected goToPage(target: number): void {
    if (target < 1 || target > this.totalPages()) {
      return;
    }
    this.page.set(target);
    this.syncQueryAndLoad();
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.requestLogoutConfirmation();
    }
  }

  private syncQueryAndLoad(): void {
    const urlTree = this.router.createUrlTree([], {
      relativeTo: this.route,
      queryParams: {
        series: this.selectedSeries() || null,
        speaker: this.selectedSpeaker() || null,
        bibleBook: this.selectedBibleBook() || null,
        tag: this.selectedTag() || null,
        search: this.appliedSearch() || null,
        page: this.page() > 1 ? this.page() : null
      }
    });
    this.location.replaceState(this.router.serializeUrl(urlTree));
    this.loadCatalog();
  }

  private loadCatalog(): void {
    this.catalogTrigger$.next();
  }
}
