export type SiteSearchCategory = 'page' | 'section' | 'action';

export type PublicSearchScope =
  | 'all'
  | 'sermons'
  | 'series'
  | 'events'
  | 'schedules'
  | 'broadcasts'
  | 'donations'
  | 'site';

export type SiteSearchIconName =
  | 'home'
  | 'book'
  | 'live'
  | 'map-pin'
  | 'heart'
  | 'info'
  | 'users'
  | 'calendar'
  | 'clock'
  | 'layers'
  | 'shield'
  | 'help'
  | 'sparkles';

export interface StaticSiteSearchItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly category: SiteSearchCategory;
  readonly categoryLabel: string;
  readonly route: string;
  readonly fragment?: string;
  readonly queryParams?: Readonly<Record<string, string>>;
  readonly keywords: readonly string[];
  readonly icon: SiteSearchIconName;
  readonly featuredShortcut?: boolean;
}

export interface SiteSearchHit {
  readonly item: StaticSiteSearchItem;
  readonly score: number;
}

export interface PublicSermonSearchHit {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly speakerName: string;
  readonly speakerRole: string;
  readonly preachedOn: string;
  readonly scriptureReference: string;
  readonly bibleBook: string;
  readonly seriesSlug: string | null;
  readonly seriesTitle: string | null;
  readonly thumbnailUrl: string | null;
  readonly durationSeconds: number | null;
  readonly tags: readonly string[];
  readonly relevanceScore: number;
}

export interface PublicSeriesSearchHit {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly scriptureRange: string;
  readonly coverImageUrl: string | null;
  readonly status: string;
  readonly publishedSermonCount: number;
  readonly relevanceScore: number;
}

export interface PublicEventSearchHit {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly eventDate: string;
  readonly startTime: string;
  readonly endTime: string | null;
  readonly location: string;
  readonly imageUrl: string;
  readonly isFeatured: boolean;
  readonly isUpcoming: boolean;
  readonly relevanceScore: number;
}

export interface PublicScheduleSearchHit {
  readonly id: string;
  readonly title: string;
  readonly badge: string;
  readonly description: string;
  readonly dayOfWeek: number;
  readonly dayName: string;
  readonly startTime: string;
  readonly endTime: string | null;
  readonly modality: string;
  readonly location: string;
  readonly audienceNote: string;
  readonly isLiveStreamed: boolean;
  readonly relevanceScore: number;
}

export interface PublicBroadcastSearchHit {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly speakerName: string;
  readonly seriesName: string;
  readonly scriptureReference: string;
  readonly status: string;
  readonly scheduledStartUtc: string;
  readonly thumbnailUrl: string | null;
  readonly relevanceScore: number;
}

export interface PublicDonationSearchHit {
  readonly id: string;
  readonly kind: 'fund' | 'faq';
  readonly title: string;
  readonly snippet: string;
  readonly scriptureReference: string | null;
  readonly suggestedConcept: string | null;
  readonly fragment: string;
  readonly relevanceScore: number;
}

export interface PublicSearchResponse {
  readonly query: string;
  readonly scope: string;
  readonly totalResults: number;
  readonly totalSermons: number;
  readonly sermons: readonly PublicSermonSearchHit[];
  readonly totalSeries: number;
  readonly series: readonly PublicSeriesSearchHit[];
  readonly totalEvents: number;
  readonly events: readonly PublicEventSearchHit[];
  readonly totalSchedules: number;
  readonly schedules: readonly PublicScheduleSearchHit[];
  readonly totalBroadcasts: number;
  readonly broadcasts: readonly PublicBroadcastSearchHit[];
  readonly totalDonations: number;
  readonly donations: readonly PublicDonationSearchHit[];
}

export interface PublicSearchLiveHighlight {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly status: string;
  readonly scheduledStartUtc: string;
}

export interface PublicSearchUpcomingEvent {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly eventDate: string;
  readonly startTime: string;
  readonly location: string;
}

export interface PublicSearchSuggestionsResponse {
  readonly liveHighlight: PublicSearchLiveHighlight | null;
  readonly upcomingEvents: readonly PublicSearchUpcomingEvent[];
  readonly popularTopics: readonly string[];
}

export interface SearchFilterTab {
  readonly scope: PublicSearchScope;
  readonly label: string;
  readonly count: number;
}

export type RemoteSearchStatus = 'idle' | 'loading' | 'success' | 'error';

export type GlobalSearchActionItem =
  | {
      readonly kind: 'live-highlight';
      readonly id: string;
      readonly highlight: PublicSearchLiveHighlight;
    }
  | {
      readonly kind: 'upcoming-event';
      readonly id: string;
      readonly event: PublicSearchUpcomingEvent;
    }
  | {
      readonly kind: 'broadcast';
      readonly id: string;
      readonly hit: PublicBroadcastSearchHit;
    }
  | {
      readonly kind: 'sermon';
      readonly id: string;
      readonly hit: PublicSermonSearchHit;
    }
  | {
      readonly kind: 'sermon-catalog-link';
      readonly id: string;
      readonly query: string;
      readonly totalSermons: number;
    }
  | {
      readonly kind: 'series';
      readonly id: string;
      readonly hit: PublicSeriesSearchHit;
    }
  | {
      readonly kind: 'event';
      readonly id: string;
      readonly hit: PublicEventSearchHit;
    }
  | {
      readonly kind: 'schedule';
      readonly id: string;
      readonly hit: PublicScheduleSearchHit;
    }
  | {
      readonly kind: 'donation';
      readonly id: string;
      readonly hit: PublicDonationSearchHit;
    }
  | {
      readonly kind: 'site';
      readonly id: string;
      readonly item: StaticSiteSearchItem;
    };

export interface HighlightSegment {
  readonly text: string;
  readonly matched: boolean;
}
