import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { PublicEventsService } from '../../../shared/events/public-events.service';
import {
  ChurchEventAdmin,
  CreateChurchEventRequest,
  EventStatusFilter,
  EventTimelineFilter,
  UpdateChurchEventRequest,
  UploadedEventImageResponse
} from '../models/events-admin.models';
import { EventsAdminApiService } from './events-admin-api.service';

@Injectable()
export class EventsAdminStateService {
  private readonly api = inject(EventsAdminApiService);
  private readonly publicEventsService = inject(PublicEventsService);
  private currentMinistryId: string | null = null;

  readonly events = signal<readonly ChurchEventAdmin[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly uploadingCover = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly statusFilter = signal<EventStatusFilter>('ALL');
  readonly timelineFilter = signal<EventTimelineFilter>('ALL');
  readonly searchTerm = signal('');

  readonly publishedCount = computed(
    () => this.events().filter((item) => item.status === 'Published').length
  );

  readonly hasActiveFilters = computed(
    () =>
      this.statusFilter() !== 'ALL' ||
      this.timelineFilter() !== 'ALL' ||
      this.searchTerm().trim().length > 0
  );

  readonly filteredEvents = computed(() => {
    const status = this.statusFilter();
    const timeline = this.timelineFilter();
    const term = this.searchTerm().trim().toLowerCase();
    const todayIso = this.getTodayIsoLocal();

    return this.events().filter((item) => {
      if (status !== 'ALL' && item.status !== status) {
        return false;
      }
      if (timeline === 'UPCOMING' && item.eventDate < todayIso) {
        return false;
      }
      if (timeline === 'PAST' && item.eventDate >= todayIso) {
        return false;
      }
      if (term.length > 0) {
        const haystack = `${item.title} ${item.location} ${item.description}`.toLowerCase();
        if (!haystack.includes(term)) {
          return false;
        }
      }
      return true;
    });
  });

  load(ministryId: string): void {
    this.currentMinistryId = ministryId;
    this.refresh();
  }

  refresh(): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.api.list(this.currentMinistryId).subscribe({
      next: (items) => {
        this.events.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudieron cargar las actividades.'));
        this.loading.set(false);
      }
    });
  }

  setStatusFilter(filter: EventStatusFilter): void {
    this.statusFilter.set(filter);
  }

  setTimelineFilter(filter: EventTimelineFilter): void {
    this.timelineFilter.set(filter);
  }

  setSearchTerm(term: string): void {
    this.searchTerm.set(term);
  }

  clearFilters(): void {
    this.statusFilter.set('ALL');
    this.timelineFilter.set('ALL');
    this.searchTerm.set('');
  }

  create(payload: CreateChurchEventRequest, onSuccess?: () => void): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.create(this.currentMinistryId, payload).subscribe({
      next: (created) => {
        this.events.update((list) => this.sortEvents([...list, created]));
        this.publicEventsService.invalidateCache();
        this.saving.set(false);
        this.notice.set(`Actividad "${created.title}" creada correctamente.`);
        onSuccess?.();
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo crear la actividad.'));
        this.saving.set(false);
      }
    });
  }

  update(eventId: string, payload: UpdateChurchEventRequest, onSuccess?: () => void): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.update(this.currentMinistryId, eventId, payload).subscribe({
      next: (updated) => {
        this.events.update((list) =>
          this.sortEvents(list.map((item) => (item.id === updated.id ? updated : item)))
        );
        this.publicEventsService.invalidateCache();
        this.saving.set(false);
        this.notice.set(`Actividad "${updated.title}" actualizada.`);
        onSuccess?.();
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo actualizar la actividad.'));
        this.saving.set(false);
      }
    });
  }

  togglePublished(event: ChurchEventAdmin): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    const request$ =
      event.status === 'Published'
        ? this.api.unpublish(this.currentMinistryId, event.id)
        : this.api.publish(this.currentMinistryId, event.id);

    request$.subscribe({
      next: (updated) => {
        this.events.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        this.publicEventsService.invalidateCache();
        this.saving.set(false);
        this.notice.set(
          updated.status === 'Published'
            ? `Actividad "${updated.title}" publicada en el sitio público.`
            : `Actividad "${updated.title}" movida a borrador.`
        );
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo cambiar el estado de la actividad.'));
        this.saving.set(false);
      }
    });
  }

  cancel(event: ChurchEventAdmin): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.cancel(this.currentMinistryId, event.id).subscribe({
      next: (updated) => {
        this.events.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        this.publicEventsService.invalidateCache();
        this.saving.set(false);
        this.notice.set(`Actividad "${updated.title}" marcada como cancelada.`);
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo cancelar la actividad.'));
        this.saving.set(false);
      }
    });
  }

  moveEvent(eventId: string, direction: 'up' | 'down'): void {
    if (!this.currentMinistryId) {
      return;
    }

    const current = [...this.events()];
    const index = current.findIndex((item) => item.id === eventId);
    if (index < 0) {
      return;
    }

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= current.length) {
      return;
    }

    const [moved] = current.splice(index, 1);
    current.splice(targetIndex, 0, moved);
    const orderedIds = current.map((item) => item.id);

    this.saving.set(true);
    this.error.set(null);

    this.api.reorder(this.currentMinistryId, { orderedIds }).subscribe({
      next: (updatedList) => {
        this.events.set(updatedList);
        this.publicEventsService.invalidateCache();
        this.saving.set(false);
        this.notice.set('Orden de actividades actualizado.');
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo reordenar las actividades.'));
        this.saving.set(false);
      }
    });
  }

  uploadCover(
    file: File,
    slug: string | undefined,
    onSuccess: (response: UploadedEventImageResponse) => void,
    onError?: (message: string) => void
  ): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.uploadingCover.set(true);
    this.error.set(null);

    this.api.uploadCoverImage(this.currentMinistryId, file, slug).subscribe({
      next: (uploaded) => {
        this.uploadingCover.set(false);
        onSuccess(uploaded);
      },
      error: (err) => {
        const message = this.extractErrorMessage(err, 'No se pudo subir la imagen de portada.');
        this.uploadingCover.set(false);
        this.error.set(message);
        onError?.(message);
      }
    });
  }

  delete(event: ChurchEventAdmin): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.delete(this.currentMinistryId, event.id).subscribe({
      next: () => {
        this.events.update((list) => list.filter((item) => item.id !== event.id));
        this.publicEventsService.invalidateCache();
        this.saving.set(false);
        this.notice.set(`Actividad "${event.title}" eliminada.`);
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo eliminar la actividad.'));
        this.saving.set(false);
      }
    });
  }

  private sortEvents(items: readonly ChurchEventAdmin[]): readonly ChurchEventAdmin[] {
    return [...items].sort((a, b) => {
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      if (a.eventDate !== b.eventDate) {
        return a.eventDate.localeCompare(b.eventDate);
      }
      return a.startTime.localeCompare(b.startTime);
    });
  }

  private getTodayIsoLocal(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { detail?: string; title?: string } | null;
      if (body?.detail) {
        return body.detail;
      }
    }
    return fallback;
  }
}
