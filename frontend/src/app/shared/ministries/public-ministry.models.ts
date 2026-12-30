export interface MinistryGalleryImage {
  readonly imageUrl: string;
  readonly imageAlt?: string;
  readonly imagePosition?: string;
}

export interface PublicChurchMinistry {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly scheduleHint: string;
  readonly description: string;
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imagePosition: string;
  readonly galleryImages?: readonly MinistryGalleryImage[];
  readonly displayOrder: number;
}
