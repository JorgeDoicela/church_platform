import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { PublicSearchResponse } from './global-search.models';
import { GlobalSearchService } from './global-search.service';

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

describe('GlobalSearchService', () => {
  let service: GlobalSearchService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(GlobalSearchService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it('finds static site sections with Fuse.js tolerating typos and missing accents', () => {
    service.setQuery('donasiones');
    const hits = service.siteHits();

    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].item.route).toBe('/donaciones');

    service.setQuery('oracion');
    expect(service.siteHits().some((hit) => hit.item.route === '/envivo')).toBe(true);

    service.clearQuery();
    vi.advanceTimersByTime(300);
  });

  it('queries /public/search with debounce, populates all domains, caches results and supports scope filtering', () => {
    const mockResponse: PublicSearchResponse = {
      ...createEmptyResponse('romanos'),
      totalResults: 3,
      totalSermons: 1,
      sermons: [
        {
          id: 'sermon-1',
          slug: 'la-justicia-de-dios',
          title: 'La Justicia de Dios',
          summary: 'Estudio expositivo de Romanos 1.',
          speakerName: 'Pastor Carlos',
          speakerRole: 'Pastor',
          preachedOn: '2026-11-15',
          scriptureReference: 'Romanos 1:16-17',
          bibleBook: 'Romanos',
          seriesSlug: 'carta-a-los-romanos',
          seriesTitle: 'Carta a los Romanos',
          thumbnailUrl: null,
          durationSeconds: 2700,
          tags: ['evangelio'],
          relevanceScore: 5.4
        }
      ],
      totalSeries: 1,
      series: [
        {
          id: 'series-1',
          slug: 'carta-a-los-romanos',
          title: 'Carta a los Romanos',
          description: 'Estudio verso a verso',
          scriptureRange: 'Romanos 1-16',
          coverImageUrl: null,
          status: 'Active',
          publishedSermonCount: 8,
          relevanceScore: 4.9
        }
      ],
      totalSchedules: 1,
      schedules: [
        {
          id: 'sched-1',
          title: 'Culto Dominical',
          badge: 'Principal',
          description: 'Adoración y predicación',
          dayOfWeek: 0,
          dayName: 'Domingo',
          startTime: '10:00:00',
          endTime: '12:00:00',
          modality: 'Hybrid',
          location: 'Templo Principal',
          audienceNote: 'Toda la familia',
          isLiveStreamed: true,
          relevanceScore: 3.2
        }
      ]
    };

    service.setQuery('romanos');
    expect(service.remoteStatus()).toBe('loading');

    vi.advanceTimersByTime(220);

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiBaseUrl}/public/search` &&
        r.params.get('q') === 'romanos' &&
        r.params.get('limit') === '6'
    );
    req.flush(mockResponse);

    expect(service.remoteStatus()).toBe('success');
    expect(service.totalSermons()).toBe(1);
    expect(service.seriesHits().length).toBe(1);
    expect(service.scheduleHits().length).toBe(1);
    expect(service.filterTabs().map((t) => t.scope)).toEqual(['all', 'sermons', 'series', 'schedules']);

    service.setScope('series');
    expect(service.visibleSermonHits().length).toBe(0);
    expect(service.visibleSeriesHits().length).toBe(1);

    // Second search for the same normalized term hits the in-memory cache without HTTP call
    service.clearQuery();
    service.setQuery('Romanos');
    vi.advanceTimersByTime(250);

    expect(service.remoteStatus()).toBe('success');
    expect(service.activeScope()).toBe('all');
    expect(service.sermonHits().length).toBe(1);
  });

  it('loads dynamic suggestions lazily once when opened', () => {
    service.open();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/public/search/suggestions`);
    req.flush({
      liveHighlight: {
        id: 'live-1',
        slug: 'culto-domingo',
        title: 'Culto Dominical',
        status: 'Live',
        scheduledStartUtc: '2026-12-28T15:00:00Z'
      },
      upcomingEvents: [],
      popularTopics: ['Romanos', 'Salmos']
    });

    expect(service.suggestions()?.liveHighlight?.slug).toBe('culto-domingo');
    expect(service.popularTopics()[0]).toBe('Romanos');

    service.close();
    service.open();
    httpMock.expectNone(`${environment.apiBaseUrl}/public/search/suggestions`);
  });

  it('handles remote errors gracefully without breaking local Fuse.js results', () => {
    service.setQuery('sermones');
    vi.advanceTimersByTime(220);

    const req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/public/search`);
    req.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

    expect(service.remoteStatus()).toBe('error');
    expect(service.remoteError()).toBeTruthy();
    expect(service.siteHits().some((h) => h.item.route === '/sermones')).toBe(true);
  });

  it('persists and deduplicates recent searches cleanly', () => {
    service.recordRecentSearch('Romanos');
    service.recordRecentSearch('Horarios');
    service.recordRecentSearch('romanos');

    expect(service.recentSearches()).toEqual(['romanos', 'Horarios']);

    service.removeRecentSearch('Horarios');
    expect(service.recentSearches()).toEqual(['romanos']);

    service.clearRecentSearches();
    expect(service.recentSearches()).toEqual([]);
  });
});
