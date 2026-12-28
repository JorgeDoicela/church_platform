export type SiteSearchCategory = 'page' | 'section' | 'action';

export type SiteSearchIconName =
  | 'home'
  | 'book'
  | 'live'
  | 'map-pin'
  | 'heart'
  | 'info'
  | 'users'
  | 'calendar'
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

export interface PublicSearchResponse {
  readonly query: string;
  readonly totalSermons: number;
  readonly sermons: readonly PublicSermonSearchHit[];
}

export type RemoteSearchStatus = 'idle' | 'loading' | 'success' | 'error';

export type GlobalSearchActionItem =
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
      readonly kind: 'site';
      readonly id: string;
      readonly item: StaticSiteSearchItem;
    };

export interface HighlightSegment {
  readonly text: string;
  readonly matched: boolean;
}
