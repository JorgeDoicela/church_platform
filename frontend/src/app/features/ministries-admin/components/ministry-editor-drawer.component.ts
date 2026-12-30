import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  ChurchMinistryAdmin,
  CreateChurchMinistryRequest,
  MAX_MINISTRY_GALLERY_IMAGES,
  MINISTRY_IMAGE_POSITION_OPTIONS,
  MinistryGalleryImageItem,
  UpdateChurchMinistryRequest
} from '../models/ministries-admin.models';

export interface MinistryCoverUploadEvent {
  readonly file: File;
  readonly slug?: string;
  readonly onUploaded: (imageUrl: string) => void;
}

const DEFAULT_MINISTRY_IMAGE = '/images/landing/community/03-auditorio-adoracion-amplio.webp';

@Component({
  selector: 'app-ministry-editor-drawer',
  standalone: true,
  imports: [FormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ministry-editor-drawer.component.html',
  styleUrl: './ministry-editor-drawer.component.scss'
})
export class MinistryEditorDrawerComponent {
  readonly ministry = input<ChurchMinistryAdmin | null>(null);
  readonly defaultDisplayOrder = input(1);
  readonly saving = input(false);
  readonly uploadingCover = input(false);

  readonly closed = output<void>();
  readonly created = output<CreateChurchMinistryRequest>();
  readonly updated = output<{ readonly id: string; readonly payload: UpdateChurchMinistryRequest }>();
  readonly coverUploadRequested = output<MinistryCoverUploadEvent>();

  protected readonly maxGalleryImages = MAX_MINISTRY_GALLERY_IMAGES;
  protected readonly imagePositionOptions = MINISTRY_IMAGE_POSITION_OPTIONS;

  protected readonly name = signal('');
  protected readonly scheduleHint = signal('');
  protected readonly description = signal('');
  protected readonly galleryImages = signal<readonly MinistryGalleryImageItem[]>([]);
  protected readonly previewIndex = signal(0);
  protected readonly isActive = signal(true);
  protected readonly displayOrder = signal(1);
  protected readonly validationError = signal<string | null>(null);

  protected readonly isEditMode = computed(() => this.ministry() !== null);

  protected readonly canAddMoreImages = computed(
    () => this.galleryImages().length < this.maxGalleryImages
  );

  protected readonly activePreviewImage = computed<MinistryGalleryImageItem | null>(() => {
    const list = this.galleryImages();
    if (list.length === 0) {
      return null;
    }
    const safeIdx = Math.min(this.previewIndex(), list.length - 1);
    return list[Math.max(0, safeIdx)] ?? null;
  });

  constructor() {
    effect(() => {
      const current = this.ministry();
      this.validationError.set(null);
      this.previewIndex.set(0);

      if (current) {
        this.name.set(current.name);
        this.scheduleHint.set(current.scheduleHint);
        this.description.set(current.description);

        const initialGallery =
          current.galleryImages && current.galleryImages.length > 0
            ? current.galleryImages.map((item) => ({
                imageUrl: item.imageUrl,
                imageAlt: item.imageAlt ?? '',
                imagePosition: item.imagePosition || 'center center'
              }))
            : [
                {
                  imageUrl: current.imageUrl,
                  imageAlt: current.imageAlt ?? '',
                  imagePosition: current.imagePosition || 'center center'
                }
              ];

        this.galleryImages.set(initialGallery);
        this.isActive.set(current.isActive);
        this.displayOrder.set(current.displayOrder);
      } else {
        this.name.set('');
        this.scheduleHint.set('');
        this.description.set('');
        this.galleryImages.set([
          {
            imageUrl: DEFAULT_MINISTRY_IMAGE,
            imageAlt: '',
            imagePosition: 'center center'
          }
        ]);
        this.isActive.set(true);
        this.displayOrder.set(this.defaultDisplayOrder());
      }
    });
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.saving() && !this.uploadingCover()) {
      this.closed.emit();
    }
  }

  protected stepPreview(delta: number): void {
    const total = this.galleryImages().length;
    if (total <= 1) {
      return;
    }
    this.previewIndex.update((idx) => (idx + delta + total) % total);
  }

  protected setPreview(index: number): void {
    this.previewIndex.set(index);
  }

  protected onAddFilesSelected(domEvent: Event): void {
    const inputEl = domEvent.target as HTMLInputElement | null;
    const files = inputEl?.files ? Array.from(inputEl.files) : [];
    if (files.length === 0) {
      return;
    }

    const remainingSlots = this.maxGalleryImages - this.galleryImages().length;
    if (remainingSlots <= 0) {
      this.validationError.set(`Cada ministerio puede tener como máximo ${this.maxGalleryImages} imágenes.`);
      inputEl!.value = '';
      return;
    }

    const filesToUpload = files.slice(0, remainingSlots);
    const oversized = filesToUpload.find((f) => f.size > 10 * 1024 * 1024);
    if (oversized) {
      this.validationError.set(`La imagen "${oversized.name}" supera el máximo de 10 MB.`);
      inputEl!.value = '';
      return;
    }

    this.validationError.set(null);
    this.uploadQueue(filesToUpload, 0);
    inputEl!.value = '';
  }

  protected onReplaceFileSelected(index: number, domEvent: Event): void {
    const inputEl = domEvent.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0];
    if (!file) {
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      this.validationError.set('La imagen no puede superar los 10 MB.');
      inputEl!.value = '';
      return;
    }

    this.validationError.set(null);
    this.coverUploadRequested.emit({
      file,
      slug: this.name().trim() || undefined,
      onUploaded: (uploadedUrl) => {
        this.updateGalleryItem(index, { imageUrl: uploadedUrl });
        this.previewIndex.set(index);
      }
    });
    inputEl!.value = '';
  }

  protected addManualImageSlot(): void {
    if (!this.canAddMoreImages()) {
      return;
    }
    this.galleryImages.update((list) => [
      ...list,
      { imageUrl: '', imageAlt: '', imagePosition: 'center center' }
    ]);
    this.previewIndex.set(this.galleryImages().length - 1);
  }

  protected updateGalleryItem(index: number, patch: Partial<MinistryGalleryImageItem>): void {
    this.galleryImages.update((list) =>
      list.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  }

  protected moveGalleryItem(index: number, direction: 'up' | 'down'): void {
    const target = direction === 'up' ? index - 1 : index + 1;
    const list = [...this.galleryImages()];
    if (target < 0 || target >= list.length) {
      return;
    }
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    this.galleryImages.set(list);
    this.previewIndex.set(target);
  }

  protected removeGalleryItem(index: number): void {
    if (this.galleryImages().length <= 1) {
      return;
    }
    this.galleryImages.update((list) => list.filter((_, idx) => idx !== index));
    this.previewIndex.update((idx) => Math.min(idx, Math.max(0, this.galleryImages().length - 1)));
  }

  protected submit(): void {
    const cleanName = this.name().trim();
    const cleanSchedule = this.scheduleHint().trim();
    const cleanDesc = this.description().trim();

    if (!cleanName) {
      this.validationError.set('El nombre del ministerio o espacio es obligatorio.');
      return;
    }

    if (!cleanSchedule) {
      this.validationError.set('El horario o referencia de reunión es obligatorio.');
      return;
    }

    if (!cleanDesc) {
      this.validationError.set('La descripción es obligatoria.');
      return;
    }

    const normalizedGallery: MinistryGalleryImageItem[] = this.galleryImages()
      .map((item) => ({
        imageUrl: (item.imageUrl ?? '').trim(),
        imageAlt: (item.imageAlt ?? '').trim() || null,
        imagePosition: (item.imagePosition ?? '').trim() || 'center center'
      }))
      .filter((item) => item.imageUrl.length > 0);

    if (normalizedGallery.length === 0) {
      this.validationError.set('Debes incluir al menos una imagen de portada.');
      return;
    }

    this.validationError.set(null);
    const primary = normalizedGallery[0];

    const existing = this.ministry();
    if (existing) {
      const payload: UpdateChurchMinistryRequest = {
        name: cleanName,
        scheduleHint: cleanSchedule,
        description: cleanDesc,
        imageUrl: primary.imageUrl,
        imageAlt: primary.imageAlt,
        imagePosition: primary.imagePosition,
        galleryImages: normalizedGallery,
        isActive: this.isActive(),
        displayOrder: Math.max(0, Number(this.displayOrder()) || 0)
      };
      this.updated.emit({ id: existing.id, payload });
      return;
    }

    const payload: CreateChurchMinistryRequest = {
      name: cleanName,
      scheduleHint: cleanSchedule,
      description: cleanDesc,
      imageUrl: primary.imageUrl,
      imageAlt: primary.imageAlt,
      imagePosition: primary.imagePosition,
      galleryImages: normalizedGallery,
      isActive: this.isActive(),
      displayOrder: Math.max(0, Number(this.displayOrder()) || this.defaultDisplayOrder())
    };
    this.created.emit(payload);
  }

  private uploadQueue(files: readonly File[], index: number): void {
    if (index >= files.length) {
      return;
    }

    const file = files[index];
    this.coverUploadRequested.emit({
      file,
      slug: this.name().trim() || undefined,
      onUploaded: (uploadedUrl) => {
        this.galleryImages.update((list) => {
          if (list.length === 1 && list[0].imageUrl === DEFAULT_MINISTRY_IMAGE && !this.isEditMode()) {
            return [{ imageUrl: uploadedUrl, imageAlt: '', imagePosition: 'center center' }];
          }
          if (list.length >= this.maxGalleryImages) {
            return list;
          }
          return [...list, { imageUrl: uploadedUrl, imageAlt: '', imagePosition: 'center center' }];
        });
        this.previewIndex.set(this.galleryImages().length - 1);
        this.uploadQueue(files, index + 1);
      }
    });
  }
}
