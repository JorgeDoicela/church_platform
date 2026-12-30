import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  ChurchMinistryAdmin,
  CreateChurchMinistryRequest,
  MINISTRY_IMAGE_POSITION_OPTIONS,
  UpdateChurchMinistryRequest
} from '../models/ministries-admin.models';

export interface MinistryCoverUploadEvent {
  readonly file: File;
  readonly slug?: string;
  readonly onUploaded: (imageUrl: string) => void;
}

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

  protected readonly imagePositionOptions = MINISTRY_IMAGE_POSITION_OPTIONS;

  protected readonly name = signal('');
  protected readonly scheduleHint = signal('');
  protected readonly description = signal('');
  protected readonly imageUrl = signal('/images/landing/community/03-auditorio-adoracion-amplio.webp');
  protected readonly imageAlt = signal('');
  protected readonly imagePosition = signal('center center');
  protected readonly isActive = signal(true);
  protected readonly displayOrder = signal(1);
  protected readonly validationError = signal<string | null>(null);

  protected readonly isEditMode = computed(() => this.ministry() !== null);

  constructor() {
    effect(() => {
      const current = this.ministry();
      this.validationError.set(null);

      if (current) {
        this.name.set(current.name);
        this.scheduleHint.set(current.scheduleHint);
        this.description.set(current.description);
        this.imageUrl.set(current.imageUrl);
        this.imageAlt.set(current.imageAlt);
        this.imagePosition.set(current.imagePosition || 'center center');
        this.isActive.set(current.isActive);
        this.displayOrder.set(current.displayOrder);
      } else {
        this.name.set('');
        this.scheduleHint.set('');
        this.description.set('');
        this.imageUrl.set('/images/landing/community/03-auditorio-adoracion-amplio.webp');
        this.imageAlt.set('');
        this.imagePosition.set('center center');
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

  protected onCoverFileSelected(domEvent: Event): void {
    const inputEl = domEvent.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0];
    if (!file) {
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      this.validationError.set('La imagen no puede superar los 10 MB.');
      inputEl.value = '';
      return;
    }

    this.validationError.set(null);
    this.coverUploadRequested.emit({
      file,
      slug: this.name().trim() || undefined,
      onUploaded: (uploadedUrl) => {
        this.imageUrl.set(uploadedUrl);
      }
    });
    inputEl.value = '';
  }

  protected submit(): void {
    const cleanName = this.name().trim();
    const cleanSchedule = this.scheduleHint().trim();
    const cleanDesc = this.description().trim();
    const cleanImageUrl = this.imageUrl().trim();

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

    if (!cleanImageUrl) {
      this.validationError.set('Debes subir o indicar una imagen de portada.');
      return;
    }

    this.validationError.set(null);

    const existing = this.ministry();
    if (existing) {
      const payload: UpdateChurchMinistryRequest = {
        name: cleanName,
        scheduleHint: cleanSchedule,
        description: cleanDesc,
        imageUrl: cleanImageUrl,
        imageAlt: this.imageAlt().trim() || null,
        imagePosition: this.imagePosition().trim() || null,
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
      imageUrl: cleanImageUrl,
      imageAlt: this.imageAlt().trim() || null,
      imagePosition: this.imagePosition().trim() || null,
      isActive: this.isActive(),
      displayOrder: Math.max(0, Number(this.displayOrder()) || this.defaultDisplayOrder())
    };
    this.created.emit(payload);
  }
}
