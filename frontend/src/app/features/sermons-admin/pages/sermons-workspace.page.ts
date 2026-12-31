import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionService } from '../../../core/rbac/permission.service';
import { PERMISSIONS } from '../../../core/rbac/permissions.constants';
import { BroadcastSermonImportDraft } from '../../../shared/broadcasts/broadcast-sermon-import.model';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { SermonAdminRowComponent } from '../components/sermon-admin-row.component';
import { SermonEditorDrawerComponent } from '../components/sermon-editor-drawer.component';
import { SermonSeriesDrawerComponent } from '../components/sermon-series-drawer.component';
import { SermonSeriesGridComponent } from '../components/sermon-series-grid.component';
import {
  CreateSermonRequest,
  CreateSermonSeriesRequest,
  SermonAdmin,
  SermonSeriesAdmin,
  UpdateSermonRequest,
  UpdateSermonSeriesRequest
} from '../models/sermons-admin.models';
import { SermonStatusFilter, SermonsAdminStateService } from '../services/sermons-admin-state.service';

type WorkspaceTab = 'sermons' | 'series';

@Component({
  selector: 'app-sermons-workspace-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    LoaderComponent,
    SermonAdminRowComponent,
    SermonEditorDrawerComponent,
    SermonSeriesDrawerComponent,
    SermonSeriesGridComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      eyebrow="CATÁLOGO PÚBLICO"
      title="Gestión de Sermones"
      subtitle="Crea, edita, organiza por series y publica las predicaciones visibles en la portada y en /sermones.">
      <span class="published-counter font-heading">{{ state.publishedCount() }} publicados</span>
      <a class="btn btn-secondary btn-sm" routerLink="/sermones" target="_blank" rel="noopener noreferrer">
        Ver catálogo
      </a>
      <button type="button" class="btn btn-secondary btn-sm" (click)="state.refresh()">Actualizar</button>
      @if (canManage()) {
        @if (activeTab() === 'sermons') {
          <button type="button" class="btn btn-primary btn-sm" (click)="openCreateSermon()">Nuevo sermón</button>
        } @else {
          <button type="button" class="btn btn-primary btn-sm" (click)="openCreateSeries()">Nueva serie</button>
        }
      }
    </app-page-header>

    <app-error-banner [message]="state.error()" />

    @if (state.notice()) {
      <div class="notice-banner" role="status">{{ state.notice() }}</div>
    }

    <nav class="tabs" role="tablist" aria-label="Secciones de sermones">
      <button
        type="button"
        role="tab"
        class="tab"
        [class.active]="activeTab() === 'sermons'"
        (click)="activeTab.set('sermons')">
        Sermones ({{ state.sermons().length }})
      </button>
      <button
        type="button"
        role="tab"
        class="tab"
        [class.active]="activeTab() === 'series'"
        (click)="activeTab.set('series')">
        Series ({{ state.series().length }})
      </button>
    </nav>

    @if (activeTab() === 'sermons') {
      <div class="toolbar">
        <div class="filter-bar" role="group" aria-label="Filtrar sermones por estado">
          @for (tab of filterTabs; track tab.value) {
            <button
              type="button"
              class="filter-pill"
              [class.active]="state.statusFilter() === tab.value"
              (click)="state.setFilter(tab.value)">
              {{ tab.label }}
            </button>
          }
        </div>

        <input
          class="input search-input"
          type="search"
          aria-label="Buscar sermones en el panel"
          placeholder="Buscar por título, predicador o pasaje..."
          [ngModel]="state.searchTerm()"
          (ngModelChange)="state.setSearch($event)" />
      </div>

      <section class="stack" aria-live="polite">
        @if (state.loading()) {
          <app-loader mode="block" size="md" label="Cargando sermones..." />
        } @else if (state.filteredSermons().length === 0) {
          <app-empty-state
            title="No hay sermones en esta vista"
            description="Crea un nuevo sermón, pega la URL de YouTube/Vimeo y publícalo para que aparezca en el catálogo público.">
            @if (canManage()) {
              <button type="button" class="btn btn-primary btn-sm" (click)="openCreateSermon()">
                Crear primer sermón
              </button>
            }
          </app-empty-state>
        } @else {
          @for (sermon of state.filteredSermons(); track sermon.id) {
            <app-sermon-admin-row
              [sermon]="sermon"
              [canManage]="canManage()"
              [canDelete]="canDelete()"
              [busy]="state.saving()"
              (edit)="openEditSermon($event)"
              (publish)="state.publish($event)"
              (unpublish)="state.unpublish($event)"
              (archive)="state.archive($event)"
              (toggleFeatured)="onToggleFeatured($event)"
              (delete)="onDeleteSermon($event)"
              (copyLink)="onCopyPublicLink($event)" />
          }
        }
      </section>
    } @else {
      <app-sermon-series-grid
        [series]="state.series()"
        [loading]="state.loading()"
        [busy]="state.saving()"
        [canManage]="canManage()"
        [canDelete]="canDelete()"
        (createRequested)="openCreateSeries()"
        (editRequested)="openEditSeries($event)"
        (deleteRequested)="onDeleteSeries($event)" />
    }

    @if (sermonDrawerOpen() && activeMinistryId()) {
      <app-sermon-editor-drawer
        [ministryId]="activeMinistryId()!"
        [sermon]="editingSermon()"
        [initialDraft]="importedDraft()"
        [seriesList]="state.series()"
        [saving]="state.saving()"
        (closed)="closeSermonDrawer()"
        (created)="onCreateSermon($event)"
        (updated)="onUpdateSermon($event)" />
    }

    @if (seriesDrawerOpen() && activeMinistryId()) {
      <app-sermon-series-drawer
        [ministryId]="activeMinistryId()!"
        [series]="editingSeries()"
        [saving]="state.saving()"
        (closed)="closeSeriesDrawer()"
        (created)="onCreateSeries($event)"
        (updated)="onUpdateSeries($event)" />
    }
  `,
  styles: [`
    .published-counter {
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
      gap: var(--space-4);
      flex-wrap: wrap;
      margin-bottom: var(--space-5);
    }

    .filter-bar {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .search-input {
      width: min(340px, 100%);
      border-radius: var(--radius-pill);
    }
  `]
})
export class SermonsWorkspacePageComponent implements OnInit {
  protected readonly state = inject(SermonsAdminStateService);
  private readonly authService = inject(AuthService);
  private readonly permissionService = inject(PermissionService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly activeTab = signal<WorkspaceTab>('sermons');
  protected readonly activeMinistryId = signal<string | null>(null);
  protected readonly sermonDrawerOpen = signal(false);
  protected readonly editingSermonId = signal<string | null>(null);
  protected readonly importedDraft = signal<BroadcastSermonImportDraft | null>(null);
  protected readonly seriesDrawerOpen = signal(false);
  protected readonly editingSeriesId = signal<string | null>(null);

  protected readonly editingSermon = computed<SermonAdmin | null>(() => {
    const id = this.editingSermonId();
    return id ? this.state.sermons().find((s) => s.id === id) ?? null : null;
  });

  protected readonly editingSeries = computed<SermonSeriesAdmin | null>(() => {
    const id = this.editingSeriesId();
    return id ? this.state.series().find((s) => s.id === id) ?? null : null;
  });

  protected readonly canManage = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.sermons.catalogManage)
  );

  protected readonly canDelete = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.sermons.catalogDelete)
  );

  protected readonly filterTabs: readonly { value: SermonStatusFilter; label: string }[] = [
    { value: 'All', label: 'Todos' },
    { value: 'Published', label: 'Publicados' },
    { value: 'Draft', label: 'Borradores' },
    { value: 'Archived', label: 'Archivados' }
  ];

  ngOnInit(): void {
    const ministryId = this.authService.getMinistryIdByCode('communications');
    if (ministryId) {
      this.activeMinistryId.set(ministryId);
      this.state.initialize(ministryId);
    }

    if (isPlatformBrowser(this.platformId) && this.canManage()) {
      const state = window.history.state as { broadcastImport?: BroadcastSermonImportDraft } | null;
      if (state?.broadcastImport) {
        this.importedDraft.set(state.broadcastImport);
        this.editingSermonId.set(null);
        this.activeTab.set('sermons');
        this.sermonDrawerOpen.set(true);
        const { broadcastImport: _ignored, ...rest } = state;
        window.history.replaceState(rest, '');
      }
    }
  }

  protected openCreateSermon(): void {
    this.importedDraft.set(null);
    this.editingSermonId.set(null);
    this.sermonDrawerOpen.set(true);
  }

  protected openEditSermon(sermon: SermonAdmin): void {
    this.importedDraft.set(null);
    this.editingSermonId.set(sermon.id);
    this.sermonDrawerOpen.set(true);
  }

  protected closeSermonDrawer(): void {
    this.sermonDrawerOpen.set(false);
    this.editingSermonId.set(null);
    this.importedDraft.set(null);
  }

  protected onCreateSermon(payload: CreateSermonRequest): void {
    this.state.createSermon(payload, () => this.closeSermonDrawer());
  }

  protected onUpdateSermon(event: { id: string; payload: UpdateSermonRequest }): void {
    this.state.updateSermon(event.id, event.payload, () => this.closeSermonDrawer());
  }

  protected onToggleFeatured(sermon: SermonAdmin): void {
    this.state.setFeatured(sermon.id, !sermon.isFeatured);
  }

  protected onDeleteSermon(sermon: SermonAdmin): void {
    if (
      isPlatformBrowser(this.platformId) &&
      !window.confirm(`¿Eliminar el sermón "${sermon.title}"? Esta acción no se puede deshacer.`)
    ) {
      return;
    }
    this.state.deleteSermon(sermon.id);
  }

  protected onCopyPublicLink(sermon: SermonAdmin): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }
    const url = `${window.location.origin}/sermones/${sermon.slug}`;
    void navigator.clipboard.writeText(url).then(() => {
      this.state.flashNotice('Enlace público copiado al portapapeles.');
    });
  }

  protected openCreateSeries(): void {
    this.editingSeriesId.set(null);
    this.seriesDrawerOpen.set(true);
  }

  protected openEditSeries(series: SermonSeriesAdmin): void {
    this.editingSeriesId.set(series.id);
    this.seriesDrawerOpen.set(true);
  }

  protected closeSeriesDrawer(): void {
    this.seriesDrawerOpen.set(false);
    this.editingSeriesId.set(null);
  }

  protected onCreateSeries(payload: CreateSermonSeriesRequest): void {
    this.state.createSeries(payload, () => this.closeSeriesDrawer());
  }

  protected onUpdateSeries(event: { id: string; payload: UpdateSermonSeriesRequest }): void {
    this.state.updateSeries(event.id, event.payload, () => this.closeSeriesDrawer());
  }

  protected onDeleteSeries(series: SermonSeriesAdmin): void {
    if (
      isPlatformBrowser(this.platformId) &&
      !window.confirm(`¿Eliminar la serie "${series.title}"? Los sermones asociados permanecerán sin serie.`)
    ) {
      return;
    }
    this.state.deleteSeries(series.id);
  }
}
