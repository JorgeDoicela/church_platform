import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { PublicSearchResponse } from '../../search/global-search.models';
import { GlobalSearchService } from '../../search/global-search.service';
import { GlobalSearchModalComponent } from './global-search-modal.component';

function createEmptyResponse(query: string): PublicSearchResponse {
  return {
    query,
    scope: 'all',
    totalResults: 0,
    totalSermons: 0,
    sermons: [],
    totalSeries: 0,
    series: [],
    totalEvents: 0,
    events: [],
    totalSchedules: 0,
    schedules: [],
    totalBroadcasts: 0,
    broadcasts: [],
    totalDonations: 0,
    donations: []
  };
}

describe('GlobalSearchModalComponent', () => {
  let httpMock: HttpTestingController;
  let searchService: GlobalSearchService;
  let router: Router;

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();

    TestBed.configureTestingModule({
      imports: [GlobalSearchModalComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });

    httpMock = TestBed.inject(HttpTestingController);
    searchService = TestBed.inject(GlobalSearchService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    searchService.close();
    searchService.clearQuery();
    httpMock.verify();
    vi.useRealTimers();
    window.localStorage.clear();
  });

  function flushSuggestionsIfPending(): void {
    const reqs = httpMock.match(`${environment.apiBaseUrl}/public/search/suggestions`);
    for (const req of reqs) {
      req.flush({ liveHighlight: null, upcomingEvents: [], popularTopics: [] });
    }
  }

  it('toggles with Ctrl+K, opens with slash shortcut and closes on Escape', () => {
    const fixture = TestBed.createComponent(GlobalSearchModalComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    flushSuggestionsIfPending();
    fixture.detectChanges();

    expect(searchService.isOpen()).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(searchService.isOpen()).toBe(false);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    fixture.detectChanges();
    expect(searchService.isOpen()).toBe(true);
  });

  it('renders multi-domain hits with scope tabs, highlight marks and navigates on Enter', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(GlobalSearchModalComponent);
    searchService.open();
    flushSuggestionsIfPending();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#global-search-input') as HTMLInputElement;
    input.value = 'gracia';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    vi.advanceTimersByTime(220);

    const req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/public/search`);
    req.flush({
      ...createEmptyResponse('gracia'),
      totalResults: 2,
      totalSermons: 1,
      sermons: [
        {
          id: 's-1',
          slug: 'gracia-soberana',
          title: 'Gracia Soberana',
          summary: 'Mensaje sobre Efesios 2.',
          speakerName: 'Pastor Juan',
          speakerRole: 'Pastor',
          preachedOn: '2026-12-01',
          scriptureReference: 'Efesios 2:8',
          bibleBook: 'Efesios',
          seriesSlug: null,
          seriesTitle: null,
          thumbnailUrl: null,
          durationSeconds: 1800,
          tags: [],
          relevanceScore: 5.0
        }
      ],
      totalSeries: 1,
      series: [
        {
          id: 'ser-1',
          slug: 'doctrinas-de-la-gracia',
          title: 'Doctrinas de la Gracia',
          description: 'Estudio bíblico',
          scriptureRange: 'Efesios 1-2',
          coverImageUrl: null,
          status: 'Active',
          publishedSermonCount: 5,
          relevanceScore: 4.5
        }
      ]
    });
    fixture.detectChanges();

    const tabs = Array.from(
      fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLButtonElement>
    );
    expect(tabs.length).toBeGreaterThanOrEqual(3);
    expect(tabs.some((t) => t.textContent?.includes('Sermones'))).toBe(true);
    expect(tabs.some((t) => t.textContent?.includes('Series'))).toBe(true);

    const marks = fixture.nativeElement.querySelectorAll('mark.gs-mark');
    expect(marks.length).toBeGreaterThan(0);
    expect(marks[0].textContent).toBe('Gracia');

    const seriesTab = tabs.find((t) => t.textContent?.includes('Series'))!;
    seriesTab.click();
    fixture.detectChanges();

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/sermones'], {
      queryParams: { series: 'doctrinas-de-la-gracia' }
    });
    expect(searchService.isOpen()).toBe(false);
  });

  it('shows retry alert on remote error while keeping local Fuse.js site results usable', () => {
    const fixture = TestBed.createComponent(GlobalSearchModalComponent);
    searchService.open('donaciones');
    flushSuggestionsIfPending();
    fixture.detectChanges();

    vi.advanceTimersByTime(220);

    const req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/public/search`);
    req.flush('Error', { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();

    const alertEl = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alertEl).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Donaciones y Ofrendas');

    const retryBtn = alertEl?.querySelector('button') as HTMLButtonElement;
    retryBtn.click();
    fixture.detectChanges();

    const retryReq = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/public/search`);
    retryReq.flush(createEmptyResponse('donaciones'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('does not re-select the input text while typing characters', async () => {
    const fixture = TestBed.createComponent(GlobalSearchModalComponent);
    searchService.open();
    flushSuggestionsIfPending();
    fixture.detectChanges();
    await Promise.resolve();

    const input = fixture.nativeElement.querySelector('#global-search-input') as HTMLInputElement;
    const selectSpy = vi.spyOn(input, 'select');

    input.value = 'd';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await Promise.resolve();

    input.value = 'do';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await Promise.resolve();

    input.value = 'dom';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await Promise.resolve();

    expect(selectSpy).not.toHaveBeenCalled();

    searchService.clearQuery();
    vi.advanceTimersByTime(300);
  });
});
