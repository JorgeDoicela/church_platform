export type MinistryStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export interface MinistryGalleryImageItem {
  readonly imageUrl: string;
  readonly imageAlt?: string | null;
  readonly imagePosition?: string | null;
}

export interface ChurchMinistryAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly name: string;
  readonly slug: string;
  readonly scheduleHint: string;
  readonly description: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imagePosition: string;
  readonly galleryImages: readonly MinistryGalleryImageItem[];
  readonly isActive: boolean;
  readonly displayOrder: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface CreateChurchMinistryRequest {
  readonly name: string;
  readonly scheduleHint: string;
  readonly description: string;
  readonly imageUrl: string;
  readonly imageAlt?: string | null;
  readonly imagePosition?: string | null;
  readonly galleryImages?: readonly MinistryGalleryImageItem[];
  readonly isActive?: boolean;
  readonly displayOrder?: number | null;
}

export interface UpdateChurchMinistryRequest {
  readonly name: string;
  readonly scheduleHint: string;
  readonly description: string;
  readonly imageUrl: string;
  readonly imageAlt?: string | null;
  readonly imagePosition?: string | null;
  readonly galleryImages?: readonly MinistryGalleryImageItem[];
  readonly isActive: boolean;
  readonly displayOrder: number;
}

export interface ReorderChurchMinistriesRequest {
  readonly orderedIds: readonly string[];
}

export interface UploadedMinistryImageResponse {
  readonly imageUrl: string;
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly contentType: string;
}

export const MAX_MINISTRY_GALLERY_IMAGES = 8;

export const MINISTRY_IMAGE_POSITION_OPTIONS: readonly { readonly value: string; readonly label: string }[] = [
  { value: 'center center', label: 'Centro (recomendado)' },
  { value: 'center top', label: 'Superior' },
  { value: 'center 25%', label: 'Superior suave (25%)' },
  { value: 'center 35%', label: 'Centro-alto (35%)' },
  { value: 'center 65%', label: 'Centro-bajo (65%)' },
  { value: 'center bottom', label: 'Inferior' }
];
