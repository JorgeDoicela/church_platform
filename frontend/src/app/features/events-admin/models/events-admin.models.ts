export type EventStatus = 'Draft' | 'Published' | 'Cancelled';

export type EventStatusFilter = 'ALL' | EventStatus;

export type EventTimelineFilter = 'ALL' | 'UPCOMING' | 'PAST';

export interface ChurchEventAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly title: string;
  readonly slug: string;
  readonly description: string;
  readonly eventDate: string; // YYYY-MM-DD
  readonly startTime: string; // HH:mm
  readonly endTime: string | null; // HH:mm
  readonly location: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imagePosition: string;
  readonly status: EventStatus;
  readonly isFeatured: boolean;
  readonly displayOrder: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface CreateChurchEventRequest {
  readonly title: string;
  readonly description: string;
  readonly eventDate: string;
  readonly startTime: string;
  readonly endTime: string | null;
  readonly location: string;
  readonly imageUrl: string;
  readonly imageAlt: string | null;
  readonly imagePosition: string | null;
  readonly status: EventStatus;
  readonly isFeatured: boolean;
  readonly displayOrder?: number;
}

export interface UpdateChurchEventRequest {
  readonly title: string;
  readonly description: string;
  readonly eventDate: string;
  readonly startTime: string;
  readonly endTime: string | null;
  readonly location: string;
  readonly imageUrl: string;
  readonly imageAlt: string | null;
  readonly imagePosition: string | null;
  readonly status: EventStatus;
  readonly isFeatured: boolean;
  readonly displayOrder: number;
}

export interface ReorderChurchEventsRequest {
  readonly orderedIds: readonly string[];
}

export interface UploadedEventImageResponse {
  readonly imageUrl: string;
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly contentType: string;
}

export const EVENT_STATUS_OPTIONS: readonly { readonly value: EventStatus; readonly label: string }[] = [
  { value: 'Published', label: 'Publicado' },
  { value: 'Draft', label: 'Borrador' },
  { value: 'Cancelled', label: 'Cancelado' }
];

export const EVENT_IMAGE_POSITION_OPTIONS: readonly { readonly value: string; readonly label: string }[] = [
  { value: 'center 20%', label: 'Superior' },
  { value: 'center 35%', label: 'Centro superior (recomendado)' },
  { value: 'center center', label: 'Centro' },
  { value: 'center 70%', label: 'Inferior' }
];
