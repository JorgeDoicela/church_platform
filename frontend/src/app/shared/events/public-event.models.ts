export interface PublicChurchEvent {
  readonly id: string;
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
  readonly isFeatured: boolean;
  readonly displayOrder: number;
}
