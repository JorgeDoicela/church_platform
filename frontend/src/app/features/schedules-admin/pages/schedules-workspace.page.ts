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
import {
  DAY_OF_WEEK_OPTIONS,
  SCHEDULE_MODALITY_OPTIONS
} from '../../../shared/schedules/public-schedule.models';
import { ScheduleAdminRowComponent } from '../components/schedule-admin-row.component';
import { ScheduleEditorDrawerComponent } from '../components/schedule-editor-drawer.component';
import {
  CreateServiceScheduleRequest,
  ScheduleModalityFilter,
  ScheduleStatusFilter,
  ServiceScheduleAdmin,
  UpdateServiceScheduleRequest
} from '../models/schedules-admin.models';
import { SchedulesAdminStateService } from '../services/schedules-admin-state.service';

@Component({
  selector: 'app-schedules-workspace-page',
  standalone: true,
  providers: [SchedulesAdminStateService],
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    LoaderComponent,
    ScheduleAdminRowComponent,
    ScheduleEditorDrawerComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      eyebrow="REUNIONES SEMANALES"
      title="Gestión de Horarios"
      subtitle="Administra los horarios semanales de cultos y reuniones visibles en la portada y en /visitanos.">
      <span class="active-counter font-heading">{{ state.activeCount() }} activos</span>
      <a class="btn btn-secondary btn-sm" routerLink="/visitanos" target="_blank" rel="noopener noreferrer">
        Ver página pública
      </a>
      <button type="button" class="btn btn-secondary btn-sm" (click)="state.refresh()">Actualizar</button>
      @if (canManage()) {
        <button type="button" class="btn btn-primary btn-sm" (click)="openCreate()">Nuevo horario</button>
      }
    </app-page-header>

    <app-error-banner [message]="state.error()" />

    @if (state.notice()) {
      <div class="notice-banner" role="status">{{ state.notice() }}</div>
    }

    <div class="toolbar">
      <div class="filter-bar" role="group" aria-label="Filtrar horarios por estado">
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
          aria-label="Filtrar por modalidad"
          [ngModel]="state.modalityFilter()"
          (ngModelChange)="state.setModalityFilter($event)">
          <option value="ALL">Todas las modalidades</option>
          @for (opt of modalityOptions; track opt.value) {
            <option [value]="opt.value">{{ opt.label }}</option>
          }
        </select>

        <select
          class="input compact-select"
          aria-label="Filtrar por día"
          [ngModel]="state.dayFilter()"
          (ngModelChange)="onDayFilterChange($event)">
          <option value="ALL">Todos los días</option>
          @for (day of dayOptions; track day.value) {
            <option [value]="day.value">{{ day.label }}</option>
          }
        </select>

        <input
          class="input search-input"
          type="search"
          aria-label="Buscar horarios"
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
        <app-loader mode="block" size="md" label="Cargando horarios..." />
      } @else if (state.filteredSchedules().length === 0) {
        <app-empty-state
          [title]="state.hasActiveFilters() ? 'Sin coincidencias para los filtros actuales' : 'Aún no hay horarios registrados'"
          [description]="
            state.hasActiveFilters()
              ? 'Ajusta los filtros de estado, modalidad o día para ver otros horarios.'
              : 'Crea el primer horario semanal para publicarlo automáticamente en la landing y en /visitanos.'
          ">
          @if (state.hasActiveFilters()) {
            <button type="button" class="btn btn-secondary btn-sm" (click)="state.clearFilters()">
              Ver todos los horarios
            </button>
          } @else if (canManage()) {
            <button type="button" class="btn btn-primary btn-sm" (click)="openCreate()">
              Crear primer horario
            </button>
          }
        </app-empty-state>
      } @else {
        @for (item of state.filteredSchedules(); track item.id; let idx = $index; let last = $last) {
          <app-schedule-admin-row
            [schedule]="item"
            [canManage]="canManage()"
            [canDelete]="canDelete()"
            [busy]="state.saving()"
            [allowReorder]="!state.hasActiveFilters()"
            [isFirst]="idx === 0"
            [isLast]="last"
            (edit)="openEdit($event)"
            (toggleActive)="state.toggleActive($event)"
            (moveUp)="state.moveSchedule($event.id, 'up')"
            (moveDown)="state.moveSchedule($event.id, 'down')"
            (deleteRequested)="onDelete($event)" />
        }
      }
    </section>

    @if (drawerOpen()) {
      <app-schedule-editor-drawer
        [schedule]="editingSchedule()"
        [defaultDisplayOrder]="nextDisplayOrder()"
        [saving]="state.saving()"
        (closed)="closeDrawer()"
        (created)="onCreate($event)"
        (updated)="onUpdate($event)" />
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
      min-width: 150px;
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
export class SchedulesWorkspacePageComponent implements OnInit {
  protected readonly state = inject(SchedulesAdminStateService);
  private readonly authService = inject(AuthService);
  private readonly permissionService = inject(PermissionService);

  protected readonly dayOptions = DAY_OF_WEEK_OPTIONS;
  protected readonly modalityOptions = SCHEDULE_MODALITY_OPTIONS;

  protected readonly statusTabs: readonly { value: ScheduleStatusFilter; label: string }[] = [
    { value: 'ALL', label: 'Todos' },
    { value: 'ACTIVE', label: 'Activos' },
    { value: 'INACTIVE', label: 'Ocultos' }
  ];

  protected readonly drawerOpen = signal(false);
  protected readonly editingScheduleId = signal<string | null>(null);

  protected readonly editingSchedule = computed<ServiceScheduleAdmin | null>(() => {
    const id = this.editingScheduleId();
    return id ? this.state.schedules().find((item) => item.id === id) ?? null : null;
  });

  protected readonly nextDisplayOrder = computed(() => {
    const list = this.state.schedules();
    if (list.length === 0) {
      return 1;
    }
    return Math.max(...list.map((item) => item.displayOrder)) + 1;
  });

  protected readonly canManage = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.schedules.catalogManage)
  );

  protected readonly canDelete = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.schedules.catalogDelete)
  );

  ngOnInit(): void {
    const ministryId = this.authService.getMinistryIdByCode('communications');
    if (ministryId) {
      this.state.load(ministryId);
    }
  }

  protected onDayFilterChange(raw: string | number): void {
    if (raw === 'ALL') {
      this.state.setDayFilter('ALL');
      return;
    }
    const parsed = Number(raw);
    this.state.setDayFilter(Number.isFinite(parsed) ? parsed : 'ALL');
  }

  protected openCreate(): void {
    this.editingScheduleId.set(null);
    this.drawerOpen.set(true);
  }

  protected openEdit(schedule: ServiceScheduleAdmin): void {
    this.editingScheduleId.set(schedule.id);
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.editingScheduleId.set(null);
  }

  protected onCreate(payload: CreateServiceScheduleRequest): void {
    this.state.create(payload, () => this.closeDrawer());
  }

  protected onUpdate(event: { id: string; payload: UpdateServiceScheduleRequest }): void {
    this.state.update(event.id, event.payload, () => this.closeDrawer());
  }

  protected onDelete(schedule: ServiceScheduleAdmin): void {
    const confirmed = window.confirm(
      `¿Eliminar el horario "${schedule.title}"? Dejará de mostrarse inmediatamente en el sitio público.`
    );
    if (confirmed) {
      this.state.delete(schedule);
    }
  }
}
