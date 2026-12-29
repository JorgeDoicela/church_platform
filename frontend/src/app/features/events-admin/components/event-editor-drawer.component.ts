import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  formatEventDateLabel,
  formatEventTimeRange
} from '../../../shared/events/public-event.utils';
import {
  ChurchEventAdmin,
  CreateChurchEventRequest,
  EVENT_IMAGE_POSITION_OPTIONS,
  EVENT_STATUS_OPTIONS,
  EventStatus,
  UpdateChurchEventRequest
} from '../models/events-admin.models';

export interface EventCoverUploadEvent {
  readonly file: File;
  readonly slug?: string;
  readonly onUploaded: (imageUrl: string) => void;
}

@Component({
  selector: 'app-event-editor-drawer',
  standalone: true,
  imports: [FormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './event-editor-drawer.component.html',
  styleUrl: './event-editor-drawer.component.scss'
})
export class EventEditorDrawerComponent {
  readonly event = input<ChurchEventAdmin | null>(null);
  readonly defaultDisplayOrder = input(1);
  readonly saving = input(false);
  readonly uploadingCover = input(false);

  readonly closed = output<void>();
  readonly created = output<CreateChurchEventRequest>();
  readonly updated = output<{ readonly id: string; readonly payload: UpdateChurchEventRequest }>();
  readonly coverUploadRequested = output<EventCoverUploadEvent>();

  protected readonly statusOptions = EVENT_STATUS_OPTIONS;
  protected readonly imagePositionOptions = EVENT_IMAGE_POSITION_OPTIONS;

  protected readonly title = signal('');
  protected readonly description = signal('');
  protected readonly eventDate = signal(this.getDefaultDateIso());
  protected readonly startTime = signal('19:30');
  protected readonly endTime = signal('');
  protected readonly location = signal('Templo · IBSS');
  protected readonly imageUrl = signal('/images/landing/community/16-silueta-luz-adoracion.webp');
  protected readonly imageAlt = signal('');
  protected readonly imagePosition = signal('center 35%');
  protected readonly status = signal<EventStatus>('Published');
  protected readonly isFeatured = signal(false);
  protected readonly displayOrder = signal(1);
  protected readonly validationError = signal<string | null>(null);

  protected readonly isEditMode = computed(() => this.event() !== null);

  protected readonly previewDateLabel = computed(() =>
    this.eventDate() ? formatEventDateLabel(this.eventDate()) : 'FECHA POR DEFINIR'
  );

  protected readonly previewTimeRange = computed(() =>
    this.startTime()
      ? formatEventTimeRange(this.startTime(), this.endTime().trim() || null)
      : 'Hora por definir'
  );

  protected readonly previewStatusLabel = computed(() => {
    switch (this.status()) {
      case 'Published':
        return 'Publicado';
      case 'Cancelled':
        return 'Cancelado';
      default:
        return 'Borrador';
    }
  });

  constructor() {
    effect(() => {
      const current = this.event();
      this.validationError.set(null);

      if (current) {
        this.title.set(current.title);
        this.description.set(current.description);
        this.eventDate.set(current.eventDate);
        this.startTime.set(current.startTime);
        this.endTime.set(current.endTime ?? '');
        this.location.set(current.location);
        this.imageUrl.set(current.imageUrl);
        this.imageAlt.set(current.imageAlt);
        this.imagePosition.set(current.imagePosition || 'center 35%');
        this.status.set(current.status);
        this.isFeatured.set(current.isFeatured);
        this.displayOrder.set(current.displayOrder);
      } else {
        this.title.set('');
        this.description.set('');
        this.eventDate.set(this.getDefaultDateIso());
        this.startTime.set('19:30');
        this.endTime.set('');
        this.location.set('Templo · IBSS');
        this.imageUrl.set('/images/landing/community/16-silueta-luz-adoracion.webp');
        this.imageAlt.set('');
        this.imagePosition.set('center 35%');
        this.status.set('Published');
        this.isFeatured.set(false);
        this.displayOrder.set(this.defaultDisplayOrder());
      }
    });
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.saving() && !this.uploadingCover()) {
      this.closed.emit();
    }
  }

  protected onCoverFileSelected(domEvent: Event): void {
    const inputEl = domEvent.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0];
    if (!file) {
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      this.validationError.set('La imagen de portada no puede superar los 10 MB.');
      inputEl.value = '';
      return;
    }

    this.validationError.set(null);
    this.coverUploadRequested.emit({
      file,
      slug: this.title().trim() || undefined,
      onUploaded: (uploadedUrl) => {
        this.imageUrl.set(uploadedUrl);
      }
    });
    inputEl.value = '';
  }

  protected submit(): void {
    const cleanTitle = this.title().trim();
    const cleanDesc = this.description().trim();
    const cleanLocation = this.location().trim();
    const cleanImageUrl = this.imageUrl().trim();
    const cleanEndTime = this.endTime().trim();

    if (!cleanTitle) {
      this.validationError.set('El título de la actividad es obligatorio.');
      return;
    }

    if (!this.eventDate()) {
      this.validationError.set('La fecha de la actividad es obligatoria.');
      return;
    }

    if (!this.startTime()) {
      this.validationError.set('La hora de inicio es obligatoria.');
      return;
    }

    if (cleanEndTime && cleanEndTime <= this.startTime()) {
      this.validationError.set('La hora de finalización debe ser posterior a la hora de inicio.');
      return;
    }

    if (!cleanLocation) {
      this.validationError.set('La ubicación de la actividad es obligatoria.');
      return;
    }

    if (!cleanDesc) {
      this.validationError.set('La descripción de la actividad es obligatoria.');
      return;
    }

    if (!cleanImageUrl) {
      this.validationError.set('Debes subir o especificar una imagen de portada.');
      return;
    }

    this.validationError.set(null);

    const existing = this.event();
    if (existing) {
      const payload: UpdateChurchEventRequest = {
        title: cleanTitle,
        description: cleanDesc,
        eventDate: this.eventDate(),
        startTime: this.startTime(),
        endTime: cleanEndTime || null,
        location: cleanLocation,
        imageUrl: cleanImageUrl,
        imageAlt: this.imageAlt().trim() || null,
        imagePosition: this.imagePosition().trim() || null,
        status: this.status(),
        isFeatured: this.isFeatured(),
        displayOrder: Math.max(0, Number(this.displayOrder()) || 0)
      };
      this.updated.emit({ id: existing.id, payload });
      return;
    }

    const payload: CreateChurchEventRequest = {
      title: cleanTitle,
      description: cleanDesc,
      eventDate: this.eventDate(),
      startTime: this.startTime(),
      endTime: cleanEndTime || null,
      location: cleanLocation,
      imageUrl: cleanImageUrl,
      imageAlt: this.imageAlt().trim() || null,
      imagePosition: this.imagePosition().trim() || null,
      status: this.status(),
      isFeatured: this.isFeatured(),
      displayOrder: Math.max(0, Number(this.displayOrder()) || this.defaultDisplayOrder())
    };
    this.created.emit(payload);
  }

  private getDefaultDateIso(): string {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
