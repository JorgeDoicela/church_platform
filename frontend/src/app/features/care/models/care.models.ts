export type CareGuideCategory =
  | 'Salvation'
  | 'Depression'
  | 'Anxiety'
  | 'Grief'
  | 'Loneliness'
  | 'Forgiveness'
  | 'Family'
  | 'FaithDoubts'
  | 'General';

export type CareRequestType =
  | 'PrayerRequest'
  | 'PastoralCounseling'
  | 'SalvationDecision'
  | 'UrgentSupport';

export type CareRequestUrgency = 'Normal' | 'High';

export type ContactPreference = 'None' | 'Email' | 'Phone' | 'WhatsApp' | 'InPerson';

export type CareVideoPlatform =
  | 'YouTube'
  | 'YouTubeShorts'
  | 'TikTok'
  | 'Instagram'
  | 'Facebook'
  | 'Vimeo'
  | 'Other';

export interface PublicScriptureCard {
  readonly id: string;
  readonly reference: string;
  readonly text: string;
  readonly reflection: string;
  readonly prayer: string;
  readonly displayOrder: number;
}

export interface PublicScriptureTopic {
  readonly id: string;
  readonly slug: string;
  readonly label: string;
  readonly intro: string;
  readonly relatedGuideSlug: string | null;
  readonly displayOrder: number;
  readonly verses: readonly PublicScriptureCard[];
}

export interface PublicCareVideo {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly category: CareGuideCategory;
  readonly relatedGuideSlug: string | null;
  readonly platform: CareVideoPlatform;
  readonly normalizedUrl: string;
  readonly embedUrl: string | null;
  readonly supportsEmbed: boolean;
  readonly isVertical: boolean;
  readonly thumbnailUrl: string | null;
  readonly speakerName: string | null;
  readonly durationLabel: string | null;
  readonly isFeatured: boolean;
  readonly displayOrder: number;
}

export const CARE_VIDEO_PLATFORM_LABELS: Readonly<Record<CareVideoPlatform, string>> = {
  YouTube: 'YouTube',
  YouTubeShorts: 'YouTube Shorts',
  TikTok: 'TikTok',
  Instagram: 'Instagram',
  Facebook: 'Facebook',
  Vimeo: 'Vimeo',
  Other: 'Video'
};

export interface AnchorScripture {
  readonly reference: string;
  readonly text: string;
}

export interface RelatedSermonSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly speakerName: string;
  readonly preachedDate: string;
  readonly scriptureReference: string | null;
}

export interface PublicCareGuideSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly category: CareGuideCategory;
  readonly summary: string;
  readonly isFeatured: boolean;
  readonly isCrisisTopic: boolean;
  readonly displayOrder: number;
}

export interface PublicCareGuideDetail {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly category: CareGuideCategory;
  readonly summary: string;
  readonly contentMarkdown: string;
  readonly anchorScriptures: readonly AnchorScripture[];
  readonly guidedPrayer: string | null;
  readonly relatedSermons: readonly RelatedSermonSummary[];
  readonly relatedVideos: readonly PublicCareVideo[];
  readonly isFeatured: boolean;
  readonly isCrisisTopic: boolean;
  readonly updatedAtUtc: string | null;
}

export interface PublicPastoralOverview {
  readonly guides: readonly PublicCareGuideSummary[];
  readonly scriptureTopics: readonly PublicScriptureTopic[];
  readonly videos: readonly PublicCareVideo[];
  readonly requiresTurnstile: boolean;
  readonly turnstileSiteKey: string | null;
}

export interface SubmitCareRequestPayload {
  readonly requestType: CareRequestType;
  readonly topicSlug: string | null;
  readonly requesterName: string | null;
  readonly isAnonymous: boolean;
  readonly preferredContactMethod: ContactPreference;
  readonly contactValue: string | null;
  readonly message: string;
  readonly urgencyLevel: CareRequestUrgency;
  readonly turnstileToken: string | null;
}

export interface CareRequestSubmittedResponse {
  readonly requestId: string;
  readonly confirmationMessage: string;
}

export const CARE_CATEGORY_LABELS: Readonly<Record<CareGuideCategory, string>> = {
  Salvation: 'Salvación y Evangelio',
  Depression: 'Depresión y tristeza',
  Anxiety: 'Ansiedad y temor',
  Grief: 'Duelo y pérdida',
  Loneliness: 'Soledad y desánimo',
  Forgiveness: 'Culpa y perdón',
  Family: 'Familia y matrimonio',
  FaithDoubts: 'Dudas sobre la fe',
  General: 'Vida cristiana'
};

export const CARE_REQUEST_TYPE_OPTIONS: readonly {
  readonly value: CareRequestType;
  readonly label: string;
  readonly description: string;
}[] = [
  {
    value: 'PrayerRequest',
    label: 'Petición de oración',
    description: 'Comparte un motivo por el cual deseas que oremos (puede ser anónimo).'
  },
  {
    value: 'PastoralCounseling',
    label: 'Hablar con un pastor / consejería',
    description: 'Solicita una conversación o acompañamiento pastoral confidencial.'
  },
  {
    value: 'SalvationDecision',
    label: 'Decisión de fe / Cómo ser salvo',
    description: 'Tomaste una decisión por Cristo o deseas conocer más del Evangelio.'
  },
  {
    value: 'UrgentSupport',
    label: 'Momento difícil urgente',
    description: 'Atraviesas una situación pesada hoy y necesitas atención pastoral prioritaria.'
  }
];
