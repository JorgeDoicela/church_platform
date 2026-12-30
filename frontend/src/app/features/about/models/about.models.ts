export interface AboutHeroContent {
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly verseText: string;
  readonly verseReference: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
}

export interface MissionVisionItem {
  readonly id: 'mission' | 'vision';
  readonly eyebrow: string;
  readonly title: string;
  readonly statement: string;
  readonly scriptureReference: string;
}

export interface ChurchValueItem {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly scriptureReference: string;
}

export interface HistoryMilestone {
  readonly id: string;
  readonly period: string;
  readonly title: string;
  readonly description: string;
  readonly imageUrl?: string;
  readonly imageAlt?: string;
}

export interface AboutHistoryContent {
  readonly eyebrow: string;
  readonly heading: string;
  readonly lead: string;
  readonly paragraphs: readonly string[];
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly secondaryImageUrl: string;
  readonly secondaryImageAlt: string;
  readonly milestones: readonly HistoryMilestone[];
}

export interface PastorTestimony {
  readonly eyebrow?: string;
  readonly title: string;
  readonly summary?: string;
  readonly paragraphs: readonly string[];
  readonly triggerLabel?: string;
}

export interface PastorProfile {
  readonly eyebrow: string;
  readonly fullName: string;
  readonly role: string;
  readonly summary: string;
  readonly bioParagraphs: readonly string[];
  readonly quote: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imagePosition?: string;
  readonly testimony?: PastorTestimony;
  readonly leadershipNoteTitle: string;
  readonly leadershipNote: string;
}

export interface DoctrinalPillar {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly references: readonly string[];
}

export interface MinistryGalleryImage {
  readonly imageUrl: string;
  readonly imageAlt?: string;
  readonly imagePosition?: string;
}

export interface MinistryHighlight {
  readonly id: string;
  readonly name: string;
  readonly scheduleHint: string;
  readonly description: string;
  readonly imageUrl?: string;
  readonly imageAlt?: string;
  readonly imagePosition?: string;
  readonly galleryImages?: readonly MinistryGalleryImage[];
}

export interface AboutPageContent {
  readonly churchShortName: string;
  readonly churchFullName: string;
  readonly locationLabel: string;
  readonly hero: AboutHeroContent;
  readonly missionVision: readonly MissionVisionItem[];
  readonly values: readonly ChurchValueItem[];
  readonly history: AboutHistoryContent;
  readonly pastor: PastorProfile;
  readonly beliefs: readonly DoctrinalPillar[];
  readonly ministries: readonly MinistryHighlight[];
}
