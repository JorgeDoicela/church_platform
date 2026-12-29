import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationExtras, Router } from '@angular/router';
import { filter } from 'rxjs';
import {
  GlobalSearchActionItem,
  PublicBroadcastSearchHit,
  PublicDonationSearchHit,
  PublicEventSearchHit,
  PublicScheduleSearchHit,
  PublicSearchLiveHighlight,
  PublicSearchScope,
  PublicSeriesSearchHit,
  PublicSermonSearchHit,
  StaticSiteSearchItem
} from '../../search/global-search.models';
import { GlobalSearchService } from '../../search/global-search.service';
import { LoaderComponent } from '../loader/loader.component';
import { GlobalSearchDiscoveryComponent } from './global-search-discovery.component';
import { GlobalSearchResultsComponent } from './global-search-results.component';

@Component({
  selector: 'app-global-search-modal',
  standalone: true,
  imports: [LoaderComponent, GlobalSearchDiscoveryComponent, GlobalSearchResultsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './global-search-modal.component.html',
  styleUrl: './global-search-modal.component.scss',
  host: { '(document:keydown)': 'onGlobalKeydown($event)' }
})
export class GlobalSearchModalComponent {
  protected readonly searchService = inject(GlobalSearchService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly resultsViewport = viewChild<ElementRef<HTMLElement>>('resultsViewport');

  private previousFocus: HTMLElement | null = null;
  protected readonly activeIndex = signal(-1);
  protected readonly sheetTopPx = signal(48);

  protected readonly showScopeTabs = computed(
    () => this.searchService.trimmedQuery().length >= 2 && this.searchService.filterTabs().length > 2
  );

  protected readonly hasCatalogOverflowLink = computed(
    () =>
      this.searchService.trimmedQuery().length >= 2 &&
      this.searchService.visibleSermonHits().length > 0 &&
      this.searchService.totalSermons() > this.searchService.visibleSermonHits().length
  );

  protected readonly flatActionItems = computed<readonly GlobalSearchActionItem[]>(() => {
    const clean = this.searchService.trimmedQuery();
    if (clean.length < 2) {
      const live = this.searchService.suggestions()?.liveHighlight ?? null;
      return [
        ...(live ? [{ kind: 'live-highlight' as const, id: `live-${live.id}`, highlight: live }] : []),
        ...this.searchService.featuredShortcuts.map((item) => ({
          kind: 'site' as const,
          id: item.id,
          item
        }))
      ];
    }

    return [
      ...this.searchService.visibleBroadcastHits().map((hit) => ({ kind: 'broadcast' as const, id: `broadcast-${hit.id}`, hit })),
      ...this.searchService.visibleSermonHits().map((hit) => ({ kind: 'sermon' as const, id: `sermon-${hit.id}`, hit })),
      ...(this.hasCatalogOverflowLink()
        ? [{ kind: 'sermon-catalog-link' as const, id: 'sermon-catalog-more', query: clean, totalSermons: this.searchService.totalSermons() }]
        : []),
      ...this.searchService.visibleSeriesHits().map((hit) => ({ kind: 'series' as const, id: `series-${hit.id}`, hit })),
      ...this.searchService.visibleEventHits().map((hit) => ({ kind: 'event' as const, id: `event-${hit.id}`, hit })),
      ...this.searchService.visibleScheduleHits().map((hit) => ({ kind: 'schedule' as const, id: `schedule-${hit.id}`, hit })),
      ...this.searchService.visibleDonationHits().map((hit) => ({ kind: 'donation' as const, id: `donation-${hit.id}`, hit })),
      ...this.searchService.visibleSiteHits().map((hit) => ({ kind: 'site' as const, id: `site-${hit.item.id}`, item: hit.item }))
    ];
  });

  protected readonly activeOptionDomId = computed<string | null>(() => {
    const index = this.activeIndex();
    return index >= 0 && index < this.flatActionItems().length ? `gs-option-${index}` : null;
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        if (this.searchService.isOpen()) {
          this.searchService.close();
        }
      });

    effect(() => {
      const length = this.flatActionItems().length;
      const hasQuery = this.searchService.trimmedQuery().length >= 2;
      if (length === 0) {
        this.activeIndex.set(-1);
      } else if (!hasQuery) {
        if (this.activeIndex() >= length) {
          this.activeIndex.set(-1);
        }
      } else if (this.activeIndex() < 0 || this.activeIndex() >= length) {
        this.activeIndex.set(0);
      }
    });

    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId) || !this.searchService.isOpen()) {
        return;
      }

      this.previousFocus = this.document.activeElement as HTMLElement | null;
      const initialQueryLength = untracked(() => this.searchService.trimmedQuery().length);
      this.activeIndex.set(initialQueryLength >= 2 ? 0 : -1);
      this.syncNavbarOffset();

      const body = this.document.body;
      const previousOverflow = body.style.overflow;
      body.style.overflow = 'hidden';

      const onResize = (): void => this.syncNavbarOffset();
      window.addEventListener('resize', onResize, { passive: true });

      queueMicrotask(() => {
        this.syncNavbarOffset();
        const input = untracked(() => this.searchInput()?.nativeElement);
        input?.focus();
        if (input && input.value.length > 0) {
          input.select();
        }
      });

      onCleanup(() => {
        window.removeEventListener('resize', onResize);
        body.style.overflow = previousOverflow;
        const focusTarget = this.previousFocus;
        this.previousFocus = null;
        if (focusTarget && focusTarget.isConnected) {
          queueMicrotask(() => focusTarget.focus());
        }
      });
    });
  }

  protected setActiveIndex(index: number): void {
    this.activeIndex.set(index);
  }

  protected selectScope(scope: PublicSearchScope): void {
    this.searchService.setScope(scope);
    this.activeIndex.set(0);
    this.searchInput()?.nativeElement.focus();
  }

  protected onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.searchService.toggle();
      return;
    }

    if (
      event.key === '/' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !this.searchService.isOpen() &&
      !this.isEditableTarget(event.target)
    ) {
      event.preventDefault();
      this.searchService.open();
      return;
    }

    if (event.key === 'Escape' && this.searchService.isOpen()) {
      event.preventDefault();
      this.closeModal();
    }
  }

  protected onQueryInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchService.setQuery(value);
    this.activeIndex.set(value.trim().length >= 2 ? 0 : -1);
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    const items = this.flatActionItems();
    switch (event.key) {
      case 'ArrowDown':
        if (items.length > 0) {
          event.preventDefault();
          this.moveActiveIndex(1, items.length);
        }
        break;
      case 'ArrowUp':
        if (items.length > 0) {
          event.preventDefault();
          this.moveActiveIndex(-1, items.length);
        }
        break;
      case 'Home':
        if (items.length > 0) {
          event.preventDefault();
          this.activeIndex.set(0);
          this.scrollActiveOptionIntoView(0);
        }
        break;
      case 'End':
        if (items.length > 0) {
          event.preventDefault();
          this.activeIndex.set(items.length - 1);
          this.scrollActiveOptionIntoView(items.length - 1);
        }
        break;
      case 'Enter': {
        const index = this.activeIndex();
        if (index >= 0 && index < items.length) {
          event.preventDefault();
          this.executeAction(items[index]);
        } else if (this.searchService.trimmedQuery().length >= 2) {
          event.preventDefault();
          this.openFullSermonCatalog();
        }
        break;
      }
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        if (this.searchService.query().length > 0) {
          this.searchService.clearQuery();
        } else {
          this.closeModal();
        }
        break;
    }
  }

  protected applyTerm(term: string): void {
    this.searchService.setQuery(term);
    this.activeIndex.set(term.trim().length >= 2 ? 0 : -1);
    this.searchInput()?.nativeElement.focus();
  }

  protected clearAndFocus(): void {
    this.searchService.clearQuery();
    this.activeIndex.set(-1);
    this.searchInput()?.nativeElement.focus();
  }

  protected closeModal(): void {
    this.searchService.close();
  }

  protected selectLiveHighlight(live: PublicSearchLiveHighlight): void {
    this.navigateTo(['/envivo', live.slug], undefined, false);
  }

  protected selectBroadcast(hit: PublicBroadcastSearchHit): void {
    this.navigateTo(['/envivo', hit.slug]);
  }

  protected selectSermon(hit: PublicSermonSearchHit): void {
    this.navigateTo(['/sermones', hit.slug]);
  }

  protected selectSeries(hit: PublicSeriesSearchHit): void {
    this.navigateTo(['/sermones'], { queryParams: { series: hit.slug } });
  }

  protected selectEvent(_hit: PublicEventSearchHit): void {
    this.navigateTo(['/'], { fragment: 'eventos' });
  }

  protected selectSchedule(hit: PublicScheduleSearchHit): void {
    const route = hit.isLiveStreamed && hit.modality === 'Online' ? '/envivo' : '/visitanos';
    this.navigateTo([route]);
  }

  protected selectDonation(hit: PublicDonationSearchHit): void {
    this.navigateTo(['/donaciones'], { fragment: hit.fragment });
  }

  protected selectSiteItem(item: StaticSiteSearchItem): void {
    this.navigateTo([item.route], { fragment: item.fragment, queryParams: item.queryParams });
  }

  protected openFullSermonCatalog(): void {
    const clean = this.searchService.trimmedQuery();
    this.navigateTo(['/sermones'], {
      queryParams: clean.length >= 2 ? { search: clean } : undefined
    });
  }

  private navigateTo(commands: readonly string[], extras?: NavigationExtras, record = true): void {
    if (record && this.searchService.trimmedQuery().length >= 2) {
      this.searchService.recordRecentSearch(this.searchService.trimmedQuery());
    }
    this.closeModal();
    void this.router.navigate([...commands], extras);
  }

  private executeAction(action: GlobalSearchActionItem): void {
    switch (action.kind) {
      case 'live-highlight': this.selectLiveHighlight(action.highlight); break;
      case 'broadcast': this.selectBroadcast(action.hit); break;
      case 'sermon': this.selectSermon(action.hit); break;
      case 'sermon-catalog-link': this.openFullSermonCatalog(); break;
      case 'series': this.selectSeries(action.hit); break;
      case 'event': this.selectEvent(action.hit); break;
      case 'schedule': this.selectSchedule(action.hit); break;
      case 'donation': this.selectDonation(action.hit); break;
      case 'site': this.selectSiteItem(action.item); break;
    }
  }

  private isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  private moveActiveIndex(delta: number, total: number): void {
    const current = this.activeIndex();
    const next = current < 0 ? (delta > 0 ? 0 : total - 1) : (current + delta + total) % total;
    this.activeIndex.set(next);
    this.scrollActiveOptionIntoView(next);
  }

  private scrollActiveOptionIntoView(index: number): void {
    const viewport = this.resultsViewport()?.nativeElement;
    viewport?.querySelector<HTMLElement>(`#gs-option-${index}`)?.scrollIntoView({ block: 'nearest' });
  }

  private syncNavbarOffset(): void {
    const navbarEl = this.document.querySelector<HTMLElement>('app-top-navbar header.navbar');
    this.sheetTopPx.set(navbarEl ? Math.max(0, Math.round(navbarEl.getBoundingClientRect().bottom)) : 0);
  }
}
