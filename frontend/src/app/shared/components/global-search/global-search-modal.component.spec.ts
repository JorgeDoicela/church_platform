import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { GlobalSearchService } from '../../search/global-search.service';
import { GlobalSearchModalComponent } from './global-search-modal.component';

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

  it('toggles with Ctrl+K and closes on Escape', () => {
    const fixture = TestBed.createComponent(GlobalSearchModalComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    fixture.detectChanges();

    expect(searchService.isOpen()).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.gs-quick-link.is-active')).toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(searchService.isOpen()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('renders sermon hits with highlight marks and navigates on Enter', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(GlobalSearchModalComponent);
    searchService.open();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#global-search-input') as HTMLInputElement;
    input.value = 'gracia';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    vi.advanceTimersByTime(220);

    const req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/public/search`);
    req.flush({
      query: 'gracia',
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
      ]
    });
    fixture.detectChanges();

    const marks = fixture.nativeElement.querySelectorAll('mark.gs-mark');
    expect(marks.length).toBeGreaterThan(0);
    expect(marks[0].textContent).toBe('Gracia');

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/sermones', 'gracia-soberana']);
    expect(searchService.isOpen()).toBe(false);
  });

  it('shows retry alert on remote error while keeping local Fuse.js site results usable', () => {
    const fixture = TestBed.createComponent(GlobalSearchModalComponent);
    searchService.open('donaciones');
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
    retryReq.flush({ query: 'donaciones', totalSermons: 0, sermons: [] });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });
});
