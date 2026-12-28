export interface HeroFrameSequenceManifest {
  readonly version: number;
  readonly source: string;
  readonly frameCount: number;
  readonly fps: number;
  readonly durationSeconds: number;
  readonly width: number;
  readonly height: number;
  readonly prefix: string;
  readonly pad: number;
  readonly extension: string;
  readonly poster: string;
  readonly totalBytes: number;
}

export interface HeroShowcase {
  readonly eyebrow: string;
  readonly title: string;
  readonly titleAccent?: string;
  readonly subtitle?: string;
  readonly ctaLabel: string;
  readonly ctaHref: string;
  readonly ctaRoute?: string;
  readonly secondaryCtaLabel?: string;
  readonly secondaryCtaRoute?: string;
  readonly sequenceBaseUrl?: string;
  readonly videoUrl: string;
  readonly posterUrl: string;
  readonly videoAlt: string;
}

export interface HeroSlide {
  readonly id: string;
  readonly badge: string;
  readonly title: string;
  readonly accentTitle: string;
  readonly subtitle: string;
  readonly imageUrl: string;
  readonly imagePosition?: string;
  readonly primaryCtaLabel: string;
  readonly primaryCtaHref: string;
  readonly secondaryCtaLabel?: string;
  readonly secondaryCtaHref?: string;
}

export interface InvolvementCardItem {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description?: string;
  readonly ctaLabel: string;
  readonly href: string;
  readonly route?: string;
  readonly external?: boolean;
  readonly icon: 'community' | 'globe' | 'calendar' | 'heart';
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imagePosition?: string;
}

export interface SermonItem {
  readonly id: string;
  readonly slug?: string;
  readonly seriesTag: string;
  readonly title: string;
  readonly excerpt: string;
  readonly preacher: string;
  readonly preacherRole: string;
  readonly dateLabel: string;
  readonly scriptureRef: string;
  readonly durationLabel?: string;
  readonly videoEmbedUrl?: string | null;
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imagePosition?: string;
}

export interface ChurchEventItem {
  readonly id: string;
  readonly dateLabel: string;
  readonly title: string;
  readonly timeRange: string;
  readonly location: string;
  readonly description: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imagePosition?: string;
}

export interface VisitInfo {
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly address: string;
  readonly mapsUrl: string;
  readonly directionsUrl?: string;
  readonly mapEmbedUrl?: string;
  readonly coordinatesText?: string;
  readonly scheduleSummary: string;
  readonly mapCoordinatesLabel: string;
}

export interface QuoteShowcaseCard {
  readonly id: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
}

export interface ChurchLandingContent {
  readonly churchShortName: string;
  readonly churchFullName: string;
  readonly hero: HeroShowcase;
  readonly heroSlides: readonly HeroSlide[];
  readonly involvementTitle: string;
  readonly involvementSubtitle: string;
  readonly involvementCards: readonly InvolvementCardItem[];
  readonly featuredSermonEyebrow: string;
  readonly featuredSermonHeading: string;
  readonly featuredSermon: SermonItem;
  readonly eventsEyebrow: string;
  readonly eventsHeading: string;
  readonly eventsSubtitle: string;
  readonly events: readonly ChurchEventItem[];
  readonly quoteHeading: string;
  readonly quoteText: string;
  readonly quoteAttribution: string;
  readonly quoteBackgroundUrl: string;
  readonly quoteCards: readonly QuoteShowcaseCard[];
  readonly recentSermons: readonly SermonItem[];
  readonly visitInfo: VisitInfo;
  readonly serviceTimes: readonly string[];
}
