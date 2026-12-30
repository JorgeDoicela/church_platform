import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { PublicMinistriesService } from '../../../shared/ministries/public-ministries.service';
import {
  ChurchMinistryAdmin,
  CreateChurchMinistryRequest,
  MinistryStatusFilter,
  UpdateChurchMinistryRequest,
  UploadedMinistryImageResponse
} from '../models/ministries-admin.models';
import { MinistriesAdminApiService } from './ministries-admin-api.service';

@Injectable()
export class MinistriesAdminStateService {
  private readonly api = inject(MinistriesAdminApiService);
  private readonly publicMinistriesService = inject(PublicMinistriesService);
  private currentMinistryId: string | null = null;

  readonly ministries = signal<readonly ChurchMinistryAdmin[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly uploadingCover = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly statusFilter = signal<MinistryStatusFilter>('ALL');
  readonly searchTerm = signal('');

  readonly activeCount = computed(
    () => this.ministries().filter((item) => item.isActive).length
  );

  readonly hasActiveFilters = computed(
    () => this.statusFilter() !== 'ALL' || this.searchTerm().trim().length > 0
  );

  readonly filteredMinistries = computed(() => {
    const filter = this.statusFilter();
    const term = this.searchTerm().trim().toLowerCase();

    return this.ministries().filter((item) => {
      if (filter === 'ACTIVE' && !item.isActive) {
        return false;
      }
      if (filter === 'INACTIVE' && item.isActive) {
        return false;
      }
      if (term.length > 0) {
        const haystack = `${item.name} ${item.scheduleHint} ${item.description}`.toLowerCase();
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
        this.ministries.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudieron cargar los ministerios.'));
        this.loading.set(false);
      }
    });
  }

  setStatusFilter(filter: MinistryStatusFilter): void {
    this.statusFilter.set(filter);
  }

  setSearchTerm(term: string): void {
    this.searchTerm.set(term);
  }

  clearFilters(): void {
    this.statusFilter.set('ALL');
    this.searchTerm.set('');
  }

  create(payload: CreateChurchMinistryRequest, onSuccess?: () => void): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.create(this.currentMinistryId, payload).subscribe({
      next: (created) => {
        this.ministries.update((list) => this.sortMinistries([...list, created]));
        this.publicMinistriesService.invalidateCache();
        this.saving.set(false);
        this.notice.set(`Ministerio "${created.name}" creado correctamente.`);
        onSuccess?.();
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo crear el ministerio.'));
        this.saving.set(false);
      }
    });
  }

  update(churchMinistryId: string, payload: UpdateChurchMinistryRequest, onSuccess?: () => void): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.update(this.currentMinistryId, churchMinistryId, payload).subscribe({
      next: (updated) => {
        this.ministries.update((list) =>
          this.sortMinistries(list.map((item) => (item.id === updated.id ? updated : item)))
        );
        this.publicMinistriesService.invalidateCache();
        this.saving.set(false);
        this.notice.set(`Ministerio "${updated.name}" actualizado.`);
        onSuccess?.();
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo actualizar el ministerio.'));
        this.saving.set(false);
      }
    });
  }

  toggleActive(ministry: ChurchMinistryAdmin): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    const request$ = ministry.isActive
      ? this.api.deactivate(this.currentMinistryId, ministry.id)
      : this.api.activate(this.currentMinistryId, ministry.id);

    request$.subscribe({
      next: (updated) => {
        this.ministries.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        this.publicMinistriesService.invalidateCache();
        this.saving.set(false);
        this.notice.set(
          updated.isActive
            ? `Ministerio "${updated.name}" visible en la página Conócenos.`
            : `Ministerio "${updated.name}" oculto del sitio público.`
        );
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo cambiar la visibilidad del ministerio.'));
        this.saving.set(false);
      }
    });
  }

  moveMinistry(churchMinistryId: string, direction: 'up' | 'down'): void {
    if (!this.currentMinistryId) {
      return;
    }

    const current = [...this.ministries()];
    const index = current.findIndex((item) => item.id === churchMinistryId);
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
        this.ministries.set(updatedList);
        this.publicMinistriesService.invalidateCache();
        this.saving.set(false);
        this.notice.set('Orden de ministerios actualizado.');
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo reordenar los ministerios.'));
        this.saving.set(false);
      }
    });
  }

  uploadCover(
    file: File,
    slug: string | undefined,
    onSuccess: (response: UploadedMinistryImageResponse) => void,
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
        const message = this.extractErrorMessage(err, 'No se pudo subir y convertir la imagen a WebP.');
        this.uploadingCover.set(false);
        this.error.set(message);
        onError?.(message);
      }
    });
  }

  delete(ministry: ChurchMinistryAdmin): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.delete(this.currentMinistryId, ministry.id).subscribe({
      next: () => {
        this.ministries.update((list) => list.filter((item) => item.id !== ministry.id));
        this.publicMinistriesService.invalidateCache();
        this.saving.set(false);
        this.notice.set(`Ministerio "${ministry.name}" eliminado.`);
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo eliminar el ministerio.'));
        this.saving.set(false);
      }
    });
  }

  private sortMinistries(items: readonly ChurchMinistryAdmin[]): readonly ChurchMinistryAdmin[] {
    return [...items].sort((a, b) => {
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      return a.name.localeCompare(b.name, 'es');
    });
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
