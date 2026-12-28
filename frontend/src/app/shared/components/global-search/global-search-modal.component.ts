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
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import {
  GlobalSearchActionItem,
  PublicSermonSearchHit,
  StaticSiteSearchItem
} from '../../search/global-search.models';
import { GlobalSearchService } from '../../search/global-search.service';
import { LoaderComponent } from '../loader/loader.component';
import { GlobalSearchResultsComponent } from './global-search-results.component';

@Component({
  selector: 'app-global-search-modal',
  standalone: true,
  imports: [LoaderComponent, GlobalSearchResultsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './global-search-modal.component.html',
  styleUrl: './global-search-modal.component.scss',
  host: {
    '(document:keydown)': 'onGlobalKeydown($event)'
  }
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

  protected readonly hasCatalogOverflowLink = computed(
    () =>
      this.searchService.trimmedQuery().length >= 2 &&
      this.searchService.sermonHits().length > 0 &&
      this.searchService.totalSermons() > this.searchService.sermonHits().length
  );

  protected readonly sermonCatalogLinkIndex = computed(() => this.searchService.sermonHits().length);

  protected readonly siteHitsStartIndex = computed(
    () => this.searchService.sermonHits().length + (this.hasCatalogOverflowLink() ? 1 : 0)
  );

  protected readonly flatActionItems = computed<readonly GlobalSearchActionItem[]>(() => {
    const clean = this.searchService.trimmedQuery();
    if (clean.length < 2) {
      return this.searchService.featuredShortcuts.map((item) => ({
        kind: 'site',
        id: item.id,
        item
      }));
    }

    const list: GlobalSearchActionItem[] = [];

    for (const hit of this.searchService.sermonHits()) {
      list.push({ kind: 'sermon', id: `sermon-${hit.id}`, hit });
    }

    if (this.hasCatalogOverflowLink()) {
      list.push({
        kind: 'sermon-catalog-link',
        id: 'sermon-catalog-more',
        query: clean,
        totalSermons: this.searchService.totalSermons()
      });
    }

    for (const hit of this.searchService.siteHits()) {
      list.push({ kind: 'site', id: `site-${hit.item.id}`, item: hit.item });
    }

    return list;
  });

  protected readonly activeOptionDomId = computed<string | null>(() => {
    const items = this.flatActionItems();
    const index = this.activeIndex();
    return index >= 0 && index < items.length ? `gs-option-${index}` : null;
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
      this.activeIndex.set(this.searchService.trimmedQuery().length >= 2 ? 0 : -1);
      this.syncNavbarOffset();

      const body = this.document.body;
      const previousOverflow = body.style.overflow;
      body.style.overflow = 'hidden';

      const onResize = (): void => this.syncNavbarOffset();
      window.addEventListener('resize', onResize, { passive: true });

      queueMicrotask(() => {
        this.syncNavbarOffset();
        const input = this.searchInput()?.nativeElement;
        input?.focus();
        input?.select();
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

  protected onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.searchService.toggle();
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

  protected applyRecentSearch(term: string): void {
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

  protected selectSermon(hit: PublicSermonSearchHit): void {
    this.searchService.recordRecentSearch(this.searchService.trimmedQuery());
    this.closeModal();
    void this.router.navigate(['/sermones', hit.slug]);
  }

  protected selectSiteItem(item: StaticSiteSearchItem): void {
    if (this.searchService.trimmedQuery().length >= 2) {
      this.searchService.recordRecentSearch(this.searchService.trimmedQuery());
    }
    this.closeModal();
    void this.router.navigate([item.route], {
      fragment: item.fragment,
      queryParams: item.queryParams
    });
  }

  protected openFullSermonCatalog(): void {
    const clean = this.searchService.trimmedQuery();
    if (clean.length >= 2) {
      this.searchService.recordRecentSearch(clean);
    }
    this.closeModal();
    void this.router.navigate(['/sermones'], {
      queryParams: clean.length >= 2 ? { search: clean } : undefined
    });
  }

  private executeAction(action: GlobalSearchActionItem): void {
    switch (action.kind) {
      case 'sermon':
        this.selectSermon(action.hit);
        break;
      case 'sermon-catalog-link':
        this.openFullSermonCatalog();
        break;
      case 'site':
        this.selectSiteItem(action.item);
        break;
    }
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
    if (!navbarEl) {
      this.sheetTopPx.set(0);
      return;
    }
    const bottom = Math.max(0, Math.round(navbarEl.getBoundingClientRect().bottom));
    this.sheetTopPx.set(bottom);
  }
}
