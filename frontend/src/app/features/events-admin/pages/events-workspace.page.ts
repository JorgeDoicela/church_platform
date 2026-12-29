import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionService } from '../../../core/rbac/permission.service';
import { PERMISSIONS } from '../../../core/rbac/permissions.constants';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { EventAdminRowComponent } from '../components/event-admin-row.component';
import {
  EventCoverUploadEvent,
  EventEditorDrawerComponent
} from '../components/event-editor-drawer.component';
import {
  ChurchEventAdmin,
  CreateChurchEventRequest,
  EventStatusFilter,
  EventTimelineFilter,
  UpdateChurchEventRequest
} from '../models/events-admin.models';
import { EventsAdminStateService } from '../services/events-admin-state.service';

@Component({
  selector: 'app-events-workspace-page',
  standalone: true,
  providers: [EventsAdminStateService],
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    LoaderComponent,
    EventAdminRowComponent,
    EventEditorDrawerComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      eyebrow="AGENDA CONGREGACIONAL"
      title="Gestión de Actividades"
      subtitle="Administra los próximos eventos y actividades especiales visibles en la portada del sitio público.">
      <span class="active-counter font-heading">{{ state.publishedCount() }} publicadas</span>
      <a class="btn btn-secondary btn-sm" routerLink="/" fragment="eventos" target="_blank" rel="noopener noreferrer">
        Ver en portada
      </a>
      <button type="button" class="btn btn-secondary btn-sm" (click)="state.refresh()">Actualizar</button>
      @if (canManage()) {
        <button type="button" class="btn btn-primary btn-sm" (click)="openCreate()">Nueva actividad</button>
      }
    </app-page-header>

    <app-error-banner [message]="state.error()" />

    @if (state.notice()) {
      <div class="notice-banner" role="status">{{ state.notice() }}</div>
    }

    <div class="toolbar">
      <div class="filter-bar" role="group" aria-label="Filtrar actividades por estado">
        @for (tab of statusTabs; track tab.value) {
          <button
            type="button"
            class="filter-pill"
            [class.active]="state.statusFilter() === tab.value"
            (click)="state.setStatusFilter(tab.value)">
            {{ tab.label }}
          </button>
        }
      </div>

      <div class="filter-controls">
        <select
          class="input compact-select"
          aria-label="Filtrar por vigencia"
          [ngModel]="state.timelineFilter()"
          (ngModelChange)="state.setTimelineFilter($event)">
          <option value="ALL">Todas las fechas</option>
          <option value="UPCOMING">Próximas</option>
          <option value="PAST">Pasadas</option>
        </select>

        <input
          class="input search-input"
          type="search"
          aria-label="Buscar actividades"
          placeholder="Buscar por título o lugar..."
          [ngModel]="state.searchTerm()"
          (ngModelChange)="state.setSearchTerm($event)" />

        @if (state.hasActiveFilters()) {
          <button type="button" class="btn btn-secondary btn-sm" (click)="state.clearFilters()">
            Limpiar
          </button>
        }
      </div>
    </div>

    <section class="stack" aria-live="polite">
      @if (state.loading()) {
        <app-loader mode="block" size="md" label="Cargando actividades..." />
      } @else if (state.filteredEvents().length === 0) {
        <app-empty-state
          [title]="state.hasActiveFilters() ? 'Sin coincidencias para los filtros actuales' : 'Aún no hay actividades registradas'"
          [description]="
            state.hasActiveFilters()
              ? 'Ajusta los filtros de estado, vigencia o búsqueda para ver otras actividades.'
              : 'Crea la primera actividad para publicarla automáticamente en la sección Próximas actividades.'
          ">
          @if (state.hasActiveFilters()) {
            <button type="button" class="btn btn-secondary btn-sm" (click)="state.clearFilters()">
              Ver todas las actividades
            </button>
          } @else if (canManage()) {
            <button type="button" class="btn btn-primary btn-sm" (click)="openCreate()">
              Crear primera actividad
            </button>
          }
        </app-empty-state>
      } @else {
        @for (item of state.filteredEvents(); track item.id; let idx = $index; let last = $last) {
          <app-event-admin-row
            [event]="item"
            [canManage]="canManage()"
            [canDelete]="canDelete()"
            [busy]="state.saving()"
            [allowReorder]="!state.hasActiveFilters()"
            [isFirst]="idx === 0"
            [isLast]="last"
            (edit)="openEdit($event)"
            (togglePublished)="state.togglePublished($event)"
            (cancelRequested)="onCancel($event)"
            (moveUp)="state.moveEvent($event.id, 'up')"
            (moveDown)="state.moveEvent($event.id, 'down')"
            (deleteRequested)="onDelete($event)" />
        }
      }
    </section>

    @if (drawerOpen()) {
      <app-event-editor-drawer
        [event]="editingEvent()"
        [defaultDisplayOrder]="nextDisplayOrder()"
        [saving]="state.saving()"
        [uploadingCover]="state.uploadingCover()"
        (closed)="closeDrawer()"
        (created)="onCreate($event)"
        (updated)="onUpdate($event)"
        (coverUploadRequested)="onCoverUpload($event)" />
    }
  `,
  styles: [`
    .active-counter {
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--status-success-text);
      margin-right: var(--space-1);
    }

    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      flex-wrap: wrap;
      margin-bottom: var(--space-5);
    }

    .filter-bar {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      flex-shrink: 0;
    }

    .filter-controls {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: nowrap;
      flex: 1 1 auto;
      justify-content: flex-end;
    }

    .compact-select {
      width: auto;
      min-width: 155px;
      border-radius: var(--radius-pill);
    }

    .search-input {
      width: min(240px, 100%);
      border-radius: var(--radius-pill);
    }

    @media (max-width: 1120px) {
      .filter-controls {
        flex-wrap: wrap;
        justify-content: flex-start;
      }
    }
  `]
})
export class EventsWorkspacePageComponent implements OnInit {
  protected readonly state = inject(EventsAdminStateService);
  private readonly authService = inject(AuthService);
  private readonly permissionService = inject(PermissionService);

  protected readonly statusTabs: readonly { readonly value: EventStatusFilter; readonly label: string }[] = [
    { value: 'ALL', label: 'Todas' },
    { value: 'Published', label: 'Publicadas' },
    { value: 'Draft', label: 'Borradores' },
    { value: 'Cancelled', label: 'Canceladas' }
  ];

  protected readonly drawerOpen = signal(false);
  protected readonly editingEventId = signal<string | null>(null);

  protected readonly editingEvent = computed<ChurchEventAdmin | null>(() => {
    const id = this.editingEventId();
    return id ? this.state.events().find((item) => item.id === id) ?? null : null;
  });

  protected readonly nextDisplayOrder = computed(() => {
    const list = this.state.events();
    if (list.length === 0) {
      return 1;
    }
    return Math.max(...list.map((item) => item.displayOrder)) + 1;
  });

  protected readonly canManage = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.events.catalogManage)
  );

  protected readonly canDelete = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.events.catalogDelete)
  );

  ngOnInit(): void {
    const ministryId = this.authService.getMinistryIdByCode('communications');
    if (ministryId) {
      this.state.load(ministryId);
    } else {
      this.state.error.set('No tienes acceso al ministerio de comunicaciones para administrar actividades.');
    }
  }

  protected openCreate(): void {
    this.editingEventId.set(null);
    this.drawerOpen.set(true);
  }

  protected openEdit(event: ChurchEventAdmin): void {
    this.editingEventId.set(event.id);
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.editingEventId.set(null);
  }

  protected onCreate(payload: CreateChurchEventRequest): void {
    this.state.create(payload, () => this.closeDrawer());
  }

  protected onUpdate(event: { readonly id: string; readonly payload: UpdateChurchEventRequest }): void {
    this.state.update(event.id, event.payload, () => this.closeDrawer());
  }

  protected onCoverUpload(upload: EventCoverUploadEvent): void {
    this.state.uploadCover(upload.file, upload.slug, (res) => {
      upload.onUploaded(res.imageUrl);
    });
  }

  protected onCancel(event: ChurchEventAdmin): void {
    if (!confirm(`¿Marcar la actividad "${event.title}" como cancelada? Dejará de mostrarse en el sitio público.`)) {
      return;
    }
    this.state.cancel(event);
  }

  protected onDelete(event: ChurchEventAdmin): void {
    if (!confirm(`¿Eliminar permanentemente la actividad "${event.title}"? Esta acción no se puede deshacer.`)) {
      return;
    }
    this.state.delete(event);
  }
}
