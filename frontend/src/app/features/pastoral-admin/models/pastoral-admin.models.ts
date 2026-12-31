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

export type CareGuideStatus = 'Draft' | 'Published' | 'Archived';

export type CareRequestType =
  | 'PrayerRequest'
  | 'PastoralCounseling'
  | 'SalvationDecision'
  | 'UrgentSupport';

export type CareRequestUrgency = 'Normal' | 'High';

export type CareRequestStatus = 'Pending' | 'InReview' | 'Contacted' | 'Prayed' | 'Closed';

export type ContactPreference = 'None' | 'Email' | 'Phone' | 'WhatsApp' | 'InPerson';

export interface AnchorScripture {
  readonly reference: string;
  readonly text: string;
}

export interface CareGuideAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly category: CareGuideCategory;
  readonly summary: string;
  readonly contentMarkdown: string;
  readonly anchorScriptures: readonly AnchorScripture[];
  readonly guidedPrayer: string | null;
  readonly relatedSermonIds: readonly string[];
  readonly isFeatured: boolean;
  readonly isCrisisTopic: boolean;
  readonly status: CareGuideStatus;
  readonly displayOrder: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface SaveCareGuidePayload {
  readonly slug: string | null;
  readonly title: string;
  readonly subtitle: string | null;
  readonly category: CareGuideCategory;
  readonly summary: string;
  readonly contentMarkdown: string;
  readonly anchorScriptures: readonly AnchorScripture[];
  readonly guidedPrayer: string | null;
  readonly relatedSermonIds: readonly string[];
  readonly isFeatured: boolean;
  readonly isCrisisTopic: boolean;
  readonly status: CareGuideStatus;
  readonly displayOrder: number;
}

export interface CareRequestAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly requestType: CareRequestType;
  readonly topicSlug: string | null;
  readonly requesterName: string | null;
  readonly isAnonymous: boolean;
  readonly preferredContactMethod: ContactPreference;
  readonly contactValue: string | null;
  readonly message: string;
  readonly urgencyLevel: CareRequestUrgency;
  readonly status: CareRequestStatus;
  readonly assignedUserId: string | null;
  readonly internalNotes: string | null;
  readonly reviewedAtUtc: string | null;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface UpdateCareRequestTrackingPayload {
  readonly status: CareRequestStatus;
  readonly assignedUserId: string | null;
  readonly internalNotes: string | null;
}

export const CATEGORY_OPTIONS: readonly { readonly value: CareGuideCategory; readonly label: string }[] = [
  { value: 'Salvation', label: 'Salvación y Evangelio' },
  { value: 'Depression', label: 'Depresión y tristeza' },
  { value: 'Anxiety', label: 'Ansiedad y temor' },
  { value: 'Grief', label: 'Duelo y pérdida' },
  { value: 'Loneliness', label: 'Soledad y desánimo' },
  { value: 'Forgiveness', label: 'Culpa y perdón' },
  { value: 'Family', label: 'Familia y matrimonio' },
  { value: 'FaithDoubts', label: 'Dudas sobre la fe' },
  { value: 'General', label: 'Vida cristiana' }
];

export const REQUEST_TYPE_LABELS: Readonly<Record<CareRequestType, string>> = {
  PrayerRequest: 'Petición de oración',
  PastoralCounseling: 'Consejería pastoral',
  SalvationDecision: 'Decisión de fe',
  UrgentSupport: 'Apoyo urgente'
};

export const REQUEST_STATUS_LABELS: Readonly<Record<CareRequestStatus, string>> = {
  Pending: 'Pendiente',
  InReview: 'En revisión',
  Contacted: 'Contactado',
  Prayed: 'Orado',
  Closed: 'Cerrado'
};

export const CONTACT_METHOD_LABELS: Readonly<Record<ContactPreference, string>> = {
  None: 'Sin contacto solicitado',
  Email: 'Correo electrónico',
  Phone: 'Teléfono',
  WhatsApp: 'WhatsApp',
  InPerson: 'Presencial en la iglesia'
};

export type CareVideoPlatform =
  | 'YouTube'
  | 'YouTubeShorts'
  | 'TikTok'
  | 'Instagram'
  | 'Facebook'
  | 'Vimeo'
  | 'Other';

export interface ScriptureCardAdmin {
  readonly id: string;
  readonly topicId: string;
  readonly reference: string;
  readonly verseText: string;
  readonly reflection: string;
  readonly prayer: string;
  readonly isActive: boolean;
  readonly displayOrder: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface ScriptureTopicAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly slug: string;
  readonly label: string;
  readonly intro: string;
  readonly relatedGuideSlug: string | null;
  readonly isActive: boolean;
  readonly displayOrder: number;
  readonly cards: readonly ScriptureCardAdmin[];
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface SaveScriptureTopicPayload {
  readonly slug: string | null;
  readonly label: string;
  readonly intro: string;
  readonly relatedGuideSlug: string | null;
  readonly isActive: boolean;
  readonly displayOrder: number | null;
}

export interface SaveScriptureCardPayload {
  readonly reference: string;
  readonly verseText: string;
  readonly reflection: string;
  readonly prayer: string;
  readonly isActive: boolean;
  readonly displayOrder: number | null;
}

export interface CareVideoAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly title: string;
  readonly description: string | null;
  readonly category: CareGuideCategory;
  readonly relatedGuideSlug: string | null;
  readonly platform: CareVideoPlatform;
  readonly originalUrl: string;
  readonly normalizedUrl: string;
  readonly embedUrl: string | null;
  readonly externalVideoId: string | null;
  readonly supportsEmbed: boolean;
  readonly isVertical: boolean;
  readonly thumbnailUrl: string | null;
  readonly speakerName: string | null;
  readonly durationLabel: string | null;
  readonly isFeatured: boolean;
  readonly isActive: boolean;
  readonly displayOrder: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface ResolvedCareVideoUrl {
  readonly platform: CareVideoPlatform;
  readonly normalizedUrl: string;
  readonly embedUrl: string | null;
  readonly externalVideoId: string | null;
  readonly suggestedTitle: string | null;
  readonly suggestedAuthor: string | null;
  readonly suggestedThumbnailUrl: string | null;
  readonly supportsEmbed: boolean;
  readonly isVertical: boolean;
}

export interface SaveCareVideoPayload {
  readonly title: string;
  readonly description: string | null;
  readonly category: CareGuideCategory;
  readonly relatedGuideSlug: string | null;
  readonly videoUrl: string;
  readonly isVerticalOverride: boolean | null;
  readonly thumbnailUrl: string | null;
  readonly speakerName: string | null;
  readonly durationLabel: string | null;
  readonly isFeatured: boolean;
  readonly isActive: boolean;
  readonly displayOrder: number | null;
}
