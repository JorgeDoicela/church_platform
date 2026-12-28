import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { PublicSearchResponse } from './global-search.models';
import { GlobalSearchService } from './global-search.service';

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

    // Flush debounce without firing stale requests when cleared
    service.clearQuery();
    vi.advanceTimersByTime(300);
  });

  it('queries /public/search with debounce, caches results and updates signals', () => {
    const mockResponse: PublicSearchResponse = {
      query: 'romanos',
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
    expect(service.sermonHits().length).toBe(1);
    expect(service.sermonHits()[0].slug).toBe('la-justicia-de-dios');

    // Second search for the same normalized term hits the in-memory cache without HTTP call
    service.clearQuery();
    service.setQuery('Romanos');
    vi.advanceTimersByTime(250);

    expect(service.remoteStatus()).toBe('success');
    expect(service.sermonHits().length).toBe(1);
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
