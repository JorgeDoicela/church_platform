import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { DestroyRef, Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import Fuse, { IFuseOptions } from 'fuse.js';
import { Subject, catchError, distinctUntilChanged, of, switchMap, tap, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PublicSearchResponse,
  PublicSermonSearchHit,
  RemoteSearchStatus,
  SiteSearchHit,
  StaticSiteSearchItem
} from './global-search.models';
import { normalizeSearchText } from './search-highlight.utils';
import { PUBLIC_SITE_SEARCH_INDEX } from './site-search-index.data';

const RECENT_SEARCHES_STORAGE_KEY = 'ibss.global-search.recent.v1';
const MAX_RECENT_SEARCHES = 5;
const MAX_CACHE_ENTRIES = 30;
const REMOTE_MIN_QUERY_LENGTH = 2;
const REMOTE_RESULT_LIMIT = 6;
const REMOTE_DEBOUNCE_MS = 220;

interface NormalizedSiteIndexEntry {
  readonly item: StaticSiteSearchItem;
  readonly titleFolded: string;
  readonly subtitleFolded: string;
  readonly categoryFolded: string;
  readonly keywordsFolded: readonly string[];
}

interface RemoteSearchTrigger {
  readonly term: string;
  readonly force: boolean;
}

const FUSE_OPTIONS: IFuseOptions<NormalizedSiteIndexEntry> = {
  keys: [
    { name: 'titleFolded', weight: 0.48 },
    { name: 'keywordsFolded', weight: 0.34 },
    { name: 'subtitleFolded', weight: 0.14 },
    { name: 'categoryFolded', weight: 0.04 }
  ],
  includeScore: true,
  threshold: 0.36,
  ignoreLocation: true,
  minMatchCharLength: 2,
  shouldSort: true
};

@Injectable({ providedIn: 'root' })
export class GlobalSearchService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly fuse: Fuse<NormalizedSiteIndexEntry>;
  private readonly remoteQuery$ = new Subject<RemoteSearchTrigger>();
  private readonly responseCache = new Map<string, PublicSearchResponse>();

  private readonly _isOpen = signal(false);
  private readonly _query = signal('');
  private readonly _sermonHits = signal<readonly PublicSermonSearchHit[]>([]);
  private readonly _totalSermons = signal(0);
  private readonly _remoteStatus = signal<RemoteSearchStatus>('idle');
  private readonly _remoteError = signal<string | null>(null);
  private readonly _recentSearches = signal<readonly string[]>([]);

  readonly isOpen = this._isOpen.asReadonly();
  readonly query = this._query.asReadonly();
  readonly sermonHits = this._sermonHits.asReadonly();
  readonly totalSermons = this._totalSermons.asReadonly();
  readonly remoteStatus = this._remoteStatus.asReadonly();
  readonly remoteError = this._remoteError.asReadonly();
  readonly recentSearches = this._recentSearches.asReadonly();

  readonly featuredShortcuts: readonly StaticSiteSearchItem[] = PUBLIC_SITE_SEARCH_INDEX.filter(
    (item) => item.featuredShortcut
  );

  readonly trimmedQuery = computed(() => this._query().trim());

  readonly siteHits = computed<readonly SiteSearchHit[]>(() => {
    const clean = this.trimmedQuery();
    if (clean.length < 2) {
      return [];
    }

    const foldedQuery = normalizeSearchText(clean);
    return this.fuse
      .search(foldedQuery, { limit: 6 })
      .map((match) => ({
        item: match.item.item,
        score: match.score ?? 1
      }));
  });

  readonly hasAnyResults = computed(
    () => this._sermonHits().length > 0 || this.siteHits().length > 0
  );

  constructor() {
    const normalizedIndex: NormalizedSiteIndexEntry[] = PUBLIC_SITE_SEARCH_INDEX.map((item) => ({
      item,
      titleFolded: normalizeSearchText(item.title),
      subtitleFolded: normalizeSearchText(item.subtitle),
      categoryFolded: normalizeSearchText(item.categoryLabel),
      keywordsFolded: item.keywords.map((keyword) => normalizeSearchText(keyword))
    }));

    this.fuse = new Fuse(normalizedIndex, FUSE_OPTIONS);
    this._recentSearches.set(this.loadRecentSearches());

    this.remoteQuery$
      .pipe(
        distinctUntilChanged((prev, curr) => !curr.force && prev.term === curr.term),
        switchMap(({ term, force }) => {
          if (term.length < REMOTE_MIN_QUERY_LENGTH) {
            this._sermonHits.set([]);
            this._totalSermons.set(0);
            this._remoteStatus.set('idle');
            this._remoteError.set(null);
            return of(null);
          }

          const cacheKey = normalizeSearchText(term);
          const cached = force ? undefined : this.responseCache.get(cacheKey);
          if (cached) {
            this._sermonHits.set(cached.sermons);
            this._totalSermons.set(cached.totalSermons);
            this._remoteStatus.set('success');
            this._remoteError.set(null);
            return of(null);
          }

          const delay$ = force ? of(0) : timer(REMOTE_DEBOUNCE_MS);
          return delay$.pipe(
            switchMap(() => {
              this._remoteStatus.set('loading');
              this._remoteError.set(null);

              const params = new HttpParams()
                .set('q', term)
                .set('limit', String(REMOTE_RESULT_LIMIT));

              return this.http
                .get<PublicSearchResponse>(`${environment.apiBaseUrl}/public/search`, { params })
                .pipe(
                  tap((response) => {
                    this.storeInCache(cacheKey, response);
                    this._sermonHits.set(response.sermons);
                    this._totalSermons.set(response.totalSermons);
                    this._remoteStatus.set('success');
                    this._remoteError.set(null);
                  }),
                  catchError(() => {
                    this._sermonHits.set([]);
                    this._totalSermons.set(0);
                    this._remoteStatus.set('error');
                    this._remoteError.set(
                      'No fue posible consultar los sermones en este momento. Los accesos del sitio siguen disponibles.'
                    );
                    return of(null);
                  })
                );
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  open(initialQuery?: string): void {
    if (initialQuery !== undefined) {
      this.setQuery(initialQuery);
    }
    this._isOpen.set(true);
  }

  close(): void {
    this._isOpen.set(false);
  }

  toggle(): void {
    if (this._isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  setQuery(value: string): void {
    this._query.set(value);
    const clean = value.trim();

    if (clean.length < REMOTE_MIN_QUERY_LENGTH) {
      this._sermonHits.set([]);
      this._totalSermons.set(0);
      this._remoteStatus.set('idle');
      this._remoteError.set(null);
      this.remoteQuery$.next({ term: '', force: false });
      return;
    }

    const cacheKey = normalizeSearchText(clean);
    const cached = this.responseCache.get(cacheKey);
    if (cached) {
      this._sermonHits.set(cached.sermons);
      this._totalSermons.set(cached.totalSermons);
      this._remoteStatus.set('success');
      this._remoteError.set(null);
      this.remoteQuery$.next({ term: clean, force: false });
      return;
    }

    this._remoteStatus.set('loading');
    this._remoteError.set(null);
    this.remoteQuery$.next({ term: clean, force: false });
  }

  retryRemoteSearch(): void {
    const clean = this.trimmedQuery();
    if (clean.length < REMOTE_MIN_QUERY_LENGTH) {
      return;
    }

    this.responseCache.delete(normalizeSearchText(clean));
    this._remoteStatus.set('loading');
    this._remoteError.set(null);
    this.remoteQuery$.next({ term: clean, force: true });
  }

  clearQuery(): void {
    this.setQuery('');
  }

  recordRecentSearch(term: string): void {
    const clean = term.trim();
    if (clean.length < REMOTE_MIN_QUERY_LENGTH) {
      return;
    }

    const normalized = normalizeSearchText(clean);
    const updated = [
      clean,
      ...this._recentSearches().filter((entry) => normalizeSearchText(entry) !== normalized)
    ].slice(0, MAX_RECENT_SEARCHES);

    this._recentSearches.set(updated);
    this.persistRecentSearches(updated);
  }

  removeRecentSearch(term: string): void {
    const normalized = normalizeSearchText(term);
    const updated = this._recentSearches().filter((entry) => normalizeSearchText(entry) !== normalized);
    this._recentSearches.set(updated);
    this.persistRecentSearches(updated);
  }

  clearRecentSearches(): void {
    this._recentSearches.set([]);
    this.persistRecentSearches([]);
  }

  private storeInCache(key: string, value: PublicSearchResponse): void {
    if (this.responseCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.responseCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.responseCache.delete(oldestKey);
      }
    }
    this.responseCache.set(key, value);
  }

  private loadRecentSearches(): readonly string[] {
    if (!isPlatformBrowser(this.platformId)) {
      return [];
    }

    try {
      const raw = window.localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .filter((item): item is string => typeof item === 'string' && item.trim().length >= REMOTE_MIN_QUERY_LENGTH)
        .slice(0, MAX_RECENT_SEARCHES);
    } catch {
      return [];
    }
  }

  private persistRecentSearches(entries: readonly string[]): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      if (entries.length === 0) {
        window.localStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY);
      } else {
        window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(entries));
      }
    } catch {
      // Storage unavailable (private mode or quota exceeded).
    }
  }
}
