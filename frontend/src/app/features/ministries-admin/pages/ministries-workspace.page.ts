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
import { MinistryAdminRowComponent } from '../components/ministry-admin-row.component';
import {
  MinistryCoverUploadEvent,
  MinistryEditorDrawerComponent
} from '../components/ministry-editor-drawer.component';
import {
  ChurchMinistryAdmin,
  CreateChurchMinistryRequest,
  MinistryStatusFilter,
  UpdateChurchMinistryRequest
} from '../models/ministries-admin.models';
import { MinistriesAdminStateService } from '../services/ministries-admin-state.service';

@Component({
  selector: 'app-ministries-workspace-page',
  standalone: true,
  providers: [MinistriesAdminStateService],
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    LoaderComponent,
    MinistryAdminRowComponent,
    MinistryEditorDrawerComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      eyebrow="VIDA EN COMUNIDAD"
      title="Ministerios y espacios semanales"
      subtitle="Administra los ministerios, horarios, descripciones e imágenes WebP visibles en la página Conócenos.">
      <span class="active-counter font-heading">{{ state.activeCount() }} visibles</span>
      <a class="btn btn-secondary btn-sm" routerLink="/conocenos" fragment="ministerios" target="_blank" rel="noopener noreferrer">
        Ver en Conócenos
      </a>
      <button type="button" class="btn btn-secondary btn-sm" (click)="state.refresh()">Actualizar</button>
      @if (canManage()) {
        <button type="button" class="btn btn-primary btn-sm" (click)="openCreate()">Nuevo ministerio</button>
      }
    </app-page-header>

    <app-error-banner [message]="state.error()" />

    @if (state.notice()) {
      <div class="notice-banner" role="status">{{ state.notice() }}</div>
    }

    <div class="toolbar">
      <div class="filter-bar" role="group" aria-label="Filtrar ministerios por visibilidad">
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
        <input
          class="input search-input"
          type="search"
          aria-label="Buscar ministerios"
          placeholder="Buscar por nombre o horario..."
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
        <app-loader mode="block" size="md" label="Cargando ministerios..." />
      } @else if (state.filteredMinistries().length === 0) {
        <app-empty-state
          [title]="state.hasActiveFilters() ? 'Sin coincidencias para los filtros actuales' : 'Aún no hay ministerios registrados'"
          [description]="
            state.hasActiveFilters()
              ? 'Ajusta el filtro de visibilidad o el texto de búsqueda para ver otros ministerios.'
              : 'Crea el primer ministerio o espacio semanal para mostrarlo en la página Conócenos.'
          ">
          @if (state.hasActiveFilters()) {
            <button type="button" class="btn btn-secondary btn-sm" (click)="state.clearFilters()">
              Ver todos los ministerios
            </button>
          } @else if (canManage()) {
            <button type="button" class="btn btn-primary btn-sm" (click)="openCreate()">
              Crear primer ministerio
            </button>
          }
        </app-empty-state>
      } @else {
        @for (item of state.filteredMinistries(); track item.id; let idx = $index; let last = $last) {
          <app-ministry-admin-row
            [ministry]="item"
            [canManage]="canManage()"
            [canDelete]="canDelete()"
            [busy]="state.saving()"
            [allowReorder]="!state.hasActiveFilters()"
            [isFirst]="idx === 0"
            [isLast]="last"
            (edit)="openEdit($event)"
            (toggleActive)="state.toggleActive($event)"
            (moveUp)="state.moveMinistry($event.id, 'up')"
            (moveDown)="state.moveMinistry($event.id, 'down')"
            (deleteRequested)="onDelete($event)" />
        }
      }
    </section>

    @if (drawerOpen()) {
      <app-ministry-editor-drawer
        [ministry]="editingMinistry()"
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

    .search-input {
      width: min(260px, 100%);
      border-radius: var(--radius-pill);
    }

    @media (max-width: 960px) {
      .filter-controls {
        flex-wrap: wrap;
        justify-content: flex-start;
      }
    }
  `]
})
export class MinistriesWorkspacePageComponent implements OnInit {
  protected readonly state = inject(MinistriesAdminStateService);
  private readonly authService = inject(AuthService);
  private readonly permissionService = inject(PermissionService);

  protected readonly statusTabs: readonly { readonly value: MinistryStatusFilter; readonly label: string }[] = [
    { value: 'ALL', label: 'Todos' },
    { value: 'ACTIVE', label: 'Visibles' },
    { value: 'INACTIVE', label: 'Ocultos' }
  ];

  protected readonly drawerOpen = signal(false);
  protected readonly editingMinistryId = signal<string | null>(null);

  protected readonly editingMinistry = computed<ChurchMinistryAdmin | null>(() => {
    const id = this.editingMinistryId();
    return id ? this.state.ministries().find((item) => item.id === id) ?? null : null;
  });

  protected readonly nextDisplayOrder = computed(() => {
    const list = this.state.ministries();
    if (list.length === 0) {
      return 1;
    }
    return Math.max(...list.map((item) => item.displayOrder)) + 1;
  });

  protected readonly canManage = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.ministries.catalogManage)
  );

  protected readonly canDelete = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.ministries.catalogDelete)
  );

  ngOnInit(): void {
    const ministryId = this.authService.getMinistryIdByCode('communications');
    if (ministryId) {
      this.state.load(ministryId);
    } else {
      this.state.error.set('No tienes acceso al ministerio de comunicaciones para administrar ministerios.');
    }
  }

  protected openCreate(): void {
    this.editingMinistryId.set(null);
    this.drawerOpen.set(true);
  }

  protected openEdit(ministry: ChurchMinistryAdmin): void {
    this.editingMinistryId.set(ministry.id);
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.editingMinistryId.set(null);
  }

  protected onCreate(payload: CreateChurchMinistryRequest): void {
    this.state.create(payload, () => this.closeDrawer());
  }

  protected onUpdate(event: { readonly id: string; readonly payload: UpdateChurchMinistryRequest }): void {
    this.state.update(event.id, event.payload, () => this.closeDrawer());
  }

  protected onCoverUpload(upload: MinistryCoverUploadEvent): void {
    this.state.uploadCover(upload.file, upload.slug, (res) => {
      upload.onUploaded(res.imageUrl);
    });
  }

  protected onDelete(ministry: ChurchMinistryAdmin): void {
    if (!confirm(`¿Eliminar permanentemente "${ministry.name}"? Esta acción no se puede deshacer.`)) {
      return;
    }
    this.state.delete(ministry);
  }
}
