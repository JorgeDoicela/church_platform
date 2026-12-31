import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import { PermissionService } from '../../../core/rbac/permission.service';
import { PERMISSIONS } from '../../../core/rbac/permissions.constants';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { CareGuideEditorComponent } from '../components/care-guide-editor.component';
import { CareRequestsInboxComponent } from '../components/care-requests-inbox.component';
import { CareVideosManagerComponent } from '../components/care-videos-manager.component';
import { ScriptureTopicsManagerComponent } from '../components/scripture-topics-manager.component';
import {
  CATEGORY_OPTIONS,
  CareGuideAdmin,
  CareGuideStatus,
  CareRequestAdmin,
  CareRequestStatus,
  CareVideoAdmin,
  SaveCareGuidePayload,
  SaveCareVideoPayload,
  SaveScriptureCardPayload,
  SaveScriptureTopicPayload,
  ScriptureTopicAdmin,
  UpdateCareRequestTrackingPayload
} from '../models/pastoral-admin.models';
import { PastoralAdminApiService } from '../services/pastoral-admin-api.service';

@Component({
  selector: 'app-pastoral-admin-page',
  standalone: true,
  imports: [
    FormsModule,
    PageHeaderComponent,
    LoaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    CareGuideEditorComponent,
    CareRequestsInboxComponent,
    ScriptureTopicsManagerComponent,
    CareVideosManagerComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack-lg">
      <app-page-header
        eyebrow="Ministerio de Cuidado Pastoral"
        title="Ayuda y Acompañamiento Pastoral"
        subtitle="Administra las guías bíblicas públicas de /ayuda y atiende las solicitudes confidenciales de oración, salvación y consejería." />

      @if (!contentMinistryId() && !pastoralMinistryId()) {
        <app-error-banner message="Tu cuenta no tiene asignado el ministerio de Cuidado Pastoral ni Comunicaciones." />
      } @else {
        <div class="tabs" role="tablist" aria-label="Secciones de Cuidado Pastoral">
          @if (canReadRequests() && pastoralMinistryId()) {
            <button
              type="button"
              role="tab"
              class="tab"
              [class.active]="activeTab() === 'requests'"
              [attr.aria-selected]="activeTab() === 'requests'"
              (click)="selectTab('requests')">
              Solicitudes confidenciales ({{ requests().length }})
            </button>
          }
          @if (canReadGuides() && contentMinistryId()) {
            <button
              type="button"
              role="tab"
              class="tab"
              [class.active]="activeTab() === 'guides'"
              [attr.aria-selected]="activeTab() === 'guides'"
              (click)="selectTab('guides')">
              Guías bíblicas ({{ guides().length }})
            </button>
            <button
              type="button"
              role="tab"
              class="tab"
              [class.active]="activeTab() === 'scriptures'"
              [attr.aria-selected]="activeTab() === 'scriptures'"
              (click)="selectTab('scriptures')">
              Versículos y tarjetas 3D ({{ scriptureTopics().length }})
            </button>
            <button
              type="button"
              role="tab"
              class="tab"
              [class.active]="activeTab() === 'videos'"
              [attr.aria-selected]="activeTab() === 'videos'"
              (click)="selectTab('videos')">
              Videos devocionales ({{ videos().length }})
            </button>
          }
        </div>

        @if (error()) {
          <app-error-banner [message]="error()" />
        }

        @if (activeTab() === 'requests' && canReadRequests()) {
          <div class="stack">
            <div class="toolbar">
              <select
                class="input toolbar-select"
                aria-label="Filtrar por estado"
                [ngModel]="requestStatusFilter()"
                (ngModelChange)="onRequestStatusFilterChange($event)">
                <option value="">Todos los estados</option>
                <option value="Pending">Pendiente</option>
                <option value="InReview">En revisión</option>
                <option value="Contacted">Contactado</option>
                <option value="Prayed">Orado</option>
                <option value="Closed">Cerrado</option>
              </select>

              <button type="button" class="btn btn-secondary btn-sm" (click)="loadRequests()">
                Actualizar bandeja
              </button>
            </div>

            @if (loadingRequests()) {
              <app-loader mode="block" size="md" label="Cargando solicitudes confidenciales..." />
            } @else {
              <app-care-requests-inbox
                [requests]="requests()"
                [canManage]="canManageRequests()"
                [canDelete]="canDeleteRequests()"
                [saving]="savingRequest()"
                (trackingSaved)="onSaveRequestTracking($event)"
                (deleted)="onDeleteRequest($event)" />
            }
          </div>
        }

        @if (activeTab() === 'guides' && canReadGuides()) {
          <div class="stack">
            <div class="toolbar">
              <input
                type="search"
                class="input toolbar-search"
                placeholder="Buscar guía por título o slug..."
                [ngModel]="guideSearch()"
                (ngModelChange)="guideSearch.set($event)" />

              <button type="button" class="btn btn-secondary btn-sm" (click)="loadGuides()">
                Buscar
              </button>

              @if (canManageGuides()) {
                <button type="button" class="btn btn-primary btn-sm" (click)="startNewGuide()">
                  Nueva guía bíblica
                </button>
              }
            </div>

            @if (editorOpen()) {
              <app-care-guide-editor
                [guide]="editingGuide()"
                [saving]="savingGuide()"
                (saved)="onSaveGuide($event)"
                (cancelled)="closeEditor()" />
            }

            @if (loadingGuides()) {
              <app-loader mode="block" size="md" label="Cargando guías bíblicas..." />
            } @else if (guides().length === 0) {
              <app-empty-state
                title="No hay guías registradas"
                description="Crea la primera guía pastoral para publicarla en /ayuda." />
            } @else {
              <div class="card guides-table-card">
                @for (guide of guides(); track guide.id) {
                  <div class="list-row guide-row">
                    <div class="guide-row-main">
                      <div class="guide-row-head">
                        <strong class="font-heading">{{ guide.title }}</strong>
                        <span class="pill-tag">{{ categoryLabel(guide.category) }}</span>
                        <span class="pill-tag" [class.is-published]="guide.status === 'Published'">
                          {{ statusLabel(guide.status) }}
                        </span>
                        @if (guide.isFeatured) {
                          <span class="pill-tag is-featured">Destacada</span>
                        }
                        @if (guide.isCrisisTopic) {
                          <span class="pill-tag is-crisis">Aviso crisis</span>
                        }
                      </div>
                      <p class="text-muted guide-row-sub">/ayuda/{{ guide.slug }} · {{ guide.summary }}</p>
                    </div>

                    @if (canManageGuides() || canDeleteGuides()) {
                      <div class="guide-row-actions">
                        @if (canManageGuides()) {
                          <button type="button" class="btn btn-secondary btn-sm" (click)="startEditGuide(guide)">
                            Editar
                          </button>
                          <button type="button" class="btn btn-secondary btn-sm" (click)="toggleGuidePublish(guide)">
                            {{ guide.status === 'Published' ? 'Pasar a borrador' : 'Publicar' }}
                          </button>
                        }
                        @if (canDeleteGuides()) {
                          <button type="button" class="btn btn-secondary btn-sm" (click)="onDeleteGuide(guide)">
                            Eliminar
                          </button>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }

        @if (activeTab() === 'scriptures' && canReadGuides()) {
          @if (loadingScriptures()) {
            <app-loader mode="block" size="md" label="Cargando temas y tarjetas 3D..." />
          } @else {
            <app-scripture-topics-manager
              [topics]="scriptureTopics()"
              [canManage]="canManageGuides()"
              [canDelete]="canDeleteGuides()"
              [saving]="savingScripture()"
              (topicSaved)="onSaveScriptureTopic($event)"
              (topicDeleted)="onDeleteScriptureTopic($event)"
              (cardSaved)="onSaveScriptureCard($event)"
              (cardDeleted)="onDeleteScriptureCard($event)" />
          }
        }

        @if (activeTab() === 'videos' && canReadGuides()) {
          @if (loadingVideos()) {
            <app-loader mode="block" size="md" label="Cargando videos devocionales..." />
          } @else {
            <app-care-videos-manager
              #videosManager
              [videos]="videos()"
              [canManage]="canManageGuides()"
              [canDelete]="canDeleteGuides()"
              [saving]="savingVideo()"
              [resolving]="resolvingVideo()"
              (resolveRequested)="onResolveVideoUrl($event)"
              (videoSaved)="onSaveVideo($event)"
              (thumbnailUploaded)="onUploadVideoThumbnail($event)"
              (videoDeleted)="onDeleteVideo($event)" />
          }
        }
      }
    </div>
  `,
  styles: [`
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-3);
    }

    .toolbar-select {
      width: auto;
      min-width: 200px;
    }

    .toolbar-search {
      max-width: 320px;
    }

    .guides-table-card {
      padding: var(--space-2) var(--space-4);
    }

    .guide-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-4);
      padding: var(--space-4) 0;
      border-bottom: 1px solid var(--border-subtle);
      flex-wrap: wrap;
    }

    .guide-row:last-child {
      border-bottom: 0;
    }

    .guide-row-main {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      flex: 1 1 320px;
    }

    .guide-row-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
    }

    .guide-row-sub {
      margin: 0;
      font-size: 0.85rem;
    }

    .guide-row-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .pill-tag {
      font-size: 0.74rem;
      font-weight: 600;
      padding: 0.15rem 0.6rem;
      border-radius: var(--radius-pill);
      background-color: var(--surface-elevated);
      color: var(--text-secondary);
    }

    .pill-tag.is-published {
      background-color: var(--accent-soft);
      color: var(--accent-primary);
    }

    .pill-tag.is-featured,
    .pill-tag.is-crisis {
      background-color: var(--accent-gold-soft);
      color: var(--brand-navy);
    }
  `]
})
export class PastoralAdminPageComponent implements OnInit {
  private readonly api = inject(PastoralAdminApiService);
  private readonly authService = inject(AuthService);
  private readonly permissionService = inject(PermissionService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly canReadGuides = computed(() =>
    this.permissionService.hasAnyPermission([PERMISSIONS.pastoral.guidesRead, PERMISSIONS.pastoral.guidesManage])
  );
  protected readonly canManageGuides = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.pastoral.guidesManage)
  );
  protected readonly canDeleteGuides = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.pastoral.guidesDelete)
  );
  protected readonly canReadRequests = computed(() =>
    this.permissionService.hasAnyPermission([PERMISSIONS.pastoral.requestsRead, PERMISSIONS.pastoral.requestsManage])
  );
  protected readonly canManageRequests = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.pastoral.requestsManage)
  );
  protected readonly canDeleteRequests = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.pastoral.requestsDelete)
  );

  protected readonly pastoralMinistryId = computed<string | null>(() => {
    const ministries = this.authService.user()?.ministries ?? [];
    return ministries.find((m) => m.ministryCode === 'pastoral')?.ministryId ?? null;
  });

  protected readonly contentMinistryId = computed<string | null>(() => {
    const ministries = this.authService.user()?.ministries ?? [];
    return (
      ministries.find((m) => m.ministryCode === 'pastoral')?.ministryId ??
      ministries.find((m) => m.ministryCode === 'communications')?.ministryId ??
      null
    );
  });

  private readonly videosManager = viewChild<CareVideosManagerComponent>('videosManager');

  protected readonly activeTab = signal<'requests' | 'guides' | 'scriptures' | 'videos'>('requests');
  protected readonly error = signal<string | null>(null);

  protected readonly guides = signal<readonly CareGuideAdmin[]>([]);
  protected readonly loadingGuides = signal(false);
  protected readonly guideSearch = signal('');
  protected readonly editorOpen = signal(false);
  protected readonly editingGuide = signal<CareGuideAdmin | null>(null);
  protected readonly savingGuide = signal(false);

  protected readonly requests = signal<readonly CareRequestAdmin[]>([]);
  protected readonly loadingRequests = signal(false);
  protected readonly requestStatusFilter = signal<CareRequestStatus | ''>('');
  protected readonly savingRequest = signal(false);

  protected readonly scriptureTopics = signal<readonly ScriptureTopicAdmin[]>([]);
  protected readonly loadingScriptures = signal(false);
  protected readonly savingScripture = signal(false);

  protected readonly videos = signal<readonly CareVideoAdmin[]>([]);
  protected readonly loadingVideos = signal(false);
  protected readonly savingVideo = signal(false);
  protected readonly resolvingVideo = signal(false);

  ngOnInit(): void {
    if ((!this.canReadRequests() || !this.pastoralMinistryId()) && this.canReadGuides()) {
      this.activeTab.set('guides');
    }

    if (this.canReadRequests() && this.pastoralMinistryId()) {
      this.loadRequests();
    }
    if (this.canReadGuides() && this.contentMinistryId()) {
      this.loadGuides();
      this.loadScriptureTopics();
      this.loadVideos();
    }
  }

  protected selectTab(tab: 'requests' | 'guides' | 'scriptures' | 'videos'): void {
    this.activeTab.set(tab);
    this.error.set(null);
  }

  protected loadGuides(): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    this.loadingGuides.set(true);
    this.error.set(null);
    this.api
      .listGuides(ministryId, { search: this.guideSearch() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.guides.set(list);
          this.loadingGuides.set(false);
        },
        error: (err: unknown) => {
          this.loadingGuides.set(false);
          this.error.set(this.extractError(err, 'No se pudieron cargar las guías bíblicas.'));
        }
      });
  }

  protected loadRequests(): void {
    const ministryId = this.pastoralMinistryId();
    if (!ministryId) {
      return;
    }

    this.loadingRequests.set(true);
    this.error.set(null);
    const status = this.requestStatusFilter();
    this.api
      .listRequests(ministryId, { status: status || null })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.requests.set(list);
          this.loadingRequests.set(false);
        },
        error: (err: unknown) => {
          this.loadingRequests.set(false);
          this.error.set(this.extractError(err, 'No se pudieron cargar las solicitudes pastorales.'));
        }
      });
  }

  protected onRequestStatusFilterChange(value: CareRequestStatus | ''): void {
    this.requestStatusFilter.set(value);
    this.loadRequests();
  }

  protected startNewGuide(): void {
    this.editingGuide.set(null);
    this.editorOpen.set(true);
  }

  protected startEditGuide(guide: CareGuideAdmin): void {
    this.editingGuide.set(guide);
    this.editorOpen.set(true);
  }

  protected closeEditor(): void {
    this.editorOpen.set(false);
    this.editingGuide.set(null);
  }

  protected onSaveGuide(payload: SaveCareGuidePayload): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    this.savingGuide.set(true);
    this.error.set(null);

    const editing = this.editingGuide();
    const call$ = editing
      ? this.api.updateGuide(ministryId, editing.id, payload)
      : this.api.createGuide(ministryId, payload);

    call$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.savingGuide.set(false);
        this.closeEditor();
        this.loadGuides();
      },
      error: (err: unknown) => {
        this.savingGuide.set(false);
        this.error.set(this.extractError(err, 'No se pudo guardar la guía pastoral.'));
      }
    });
  }

  protected toggleGuidePublish(guide: CareGuideAdmin): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    const nextStatus: CareGuideStatus = guide.status === 'Published' ? 'Draft' : 'Published';
    this.api
      .updateGuideStatus(ministryId, guide.id, nextStatus)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.loadGuides(),
        error: (err: unknown) => this.error.set(this.extractError(err, 'No se pudo cambiar el estado de la guía.'))
      });
  }

  protected onDeleteGuide(guide: CareGuideAdmin): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId || !confirm(`¿Eliminar la guía "${guide.title}"?`)) {
      return;
    }

    this.api
      .deleteGuide(ministryId, guide.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.loadGuides(),
        error: (err: unknown) => this.error.set(this.extractError(err, 'No se pudo eliminar la guía.'))
      });
  }

  protected onSaveRequestTracking(event: {
    readonly requestId: string;
    readonly payload: UpdateCareRequestTrackingPayload;
  }): void {
    const ministryId = this.pastoralMinistryId();
    if (!ministryId) {
      return;
    }

    this.savingRequest.set(true);
    this.error.set(null);
    this.api
      .updateRequestTracking(ministryId, event.requestId, event.payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingRequest.set(false);
          this.loadRequests();
        },
        error: (err: unknown) => {
          this.savingRequest.set(false);
          this.error.set(this.extractError(err, 'No se pudo guardar el seguimiento pastoral.'));
        }
      });
  }

  protected onDeleteRequest(requestId: string): void {
    const ministryId = this.pastoralMinistryId();
    if (!ministryId || !confirm('¿Eliminar definitivamente esta solicitud confidencial?')) {
      return;
    }

    this.savingRequest.set(true);
    this.api
      .deleteRequest(ministryId, requestId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingRequest.set(false);
          this.loadRequests();
        },
        error: (err: unknown) => {
          this.savingRequest.set(false);
          this.error.set(this.extractError(err, 'No se pudo eliminar la solicitud.'));
        }
      });
  }

  protected loadScriptureTopics(): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    this.loadingScriptures.set(true);
    this.api
      .listScriptureTopics(ministryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.scriptureTopics.set(list);
          this.loadingScriptures.set(false);
        },
        error: (err: unknown) => {
          this.loadingScriptures.set(false);
          this.error.set(this.extractError(err, 'No se pudieron cargar los temas de versículos.'));
        }
      });
  }

  protected onSaveScriptureTopic(event: {
    readonly topicId: string | null;
    readonly payload: SaveScriptureTopicPayload;
  }): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    this.savingScripture.set(true);
    this.error.set(null);
    const call$ = event.topicId
      ? this.api.updateScriptureTopic(ministryId, event.topicId, event.payload)
      : this.api.createScriptureTopic(ministryId, event.payload);

    call$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.savingScripture.set(false);
        this.loadScriptureTopics();
      },
      error: (err: unknown) => {
        this.savingScripture.set(false);
        this.error.set(this.extractError(err, 'No se pudo guardar el tema de versículos.'));
      }
    });
  }

  protected onDeleteScriptureTopic(topicId: string): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId || !confirm('¿Eliminar este tema y todas sus tarjetas 3D?')) {
      return;
    }

    this.savingScripture.set(true);
    this.api
      .deleteScriptureTopic(ministryId, topicId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingScripture.set(false);
          this.loadScriptureTopics();
        },
        error: (err: unknown) => {
          this.savingScripture.set(false);
          this.error.set(this.extractError(err, 'No se pudo eliminar el tema.'));
        }
      });
  }

  protected onSaveScriptureCard(event: {
    readonly topicId: string;
    readonly cardId: string | null;
    readonly payload: SaveScriptureCardPayload;
  }): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    this.savingScripture.set(true);
    this.error.set(null);
    const call$ = event.cardId
      ? this.api.updateScriptureCard(ministryId, event.topicId, event.cardId, event.payload)
      : this.api.createScriptureCard(ministryId, event.topicId, event.payload);

    call$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.savingScripture.set(false);
        this.loadScriptureTopics();
      },
      error: (err: unknown) => {
        this.savingScripture.set(false);
        this.error.set(this.extractError(err, 'No se pudo guardar la tarjeta de versículo.'));
      }
    });
  }

  protected onDeleteScriptureCard(event: { readonly topicId: string; readonly cardId: string }): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId || !confirm('¿Eliminar esta tarjeta 3D?')) {
      return;
    }

    this.savingScripture.set(true);
    this.api
      .deleteScriptureCard(ministryId, event.topicId, event.cardId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingScripture.set(false);
          this.loadScriptureTopics();
        },
        error: (err: unknown) => {
          this.savingScripture.set(false);
          this.error.set(this.extractError(err, 'No se pudo eliminar la tarjeta.'));
        }
      });
  }

  protected loadVideos(): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    this.loadingVideos.set(true);
    this.api
      .listVideos(ministryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.videos.set(list);
          this.loadingVideos.set(false);
        },
        error: (err: unknown) => {
          this.loadingVideos.set(false);
          this.error.set(this.extractError(err, 'No se pudieron cargar los videos devocionales.'));
        }
      });
  }

  protected onResolveVideoUrl(url: string): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    this.resolvingVideo.set(true);
    this.error.set(null);
    this.api
      .resolveVideoUrl(ministryId, url)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (meta) => {
          this.resolvingVideo.set(false);
          this.videosManager()?.applyResolvedMetadata(meta);
        },
        error: (err: unknown) => {
          this.resolvingVideo.set(false);
          this.error.set(this.extractError(err, 'No se pudo analizar el enlace del video.'));
        }
      });
  }

  protected onSaveVideo(event: {
    readonly videoId: string | null;
    readonly payload: SaveCareVideoPayload;
  }): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    this.savingVideo.set(true);
    this.error.set(null);
    const call$ = event.videoId
      ? this.api.updateVideo(ministryId, event.videoId, event.payload)
      : this.api.createVideo(ministryId, event.payload);

    call$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.savingVideo.set(false);
        this.loadVideos();
      },
      error: (err: unknown) => {
        this.savingVideo.set(false);
        this.error.set(this.extractError(err, 'No se pudo guardar el video devocional.'));
      }
    });
  }

  protected onUploadVideoThumbnail(event: { readonly videoId: string; readonly file: File }): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId) {
      return;
    }

    this.savingVideo.set(true);
    this.error.set(null);
    this.api
      .uploadVideoThumbnail(ministryId, event.videoId, event.file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingVideo.set(false);
          this.loadVideos();
        },
        error: (err: unknown) => {
          this.savingVideo.set(false);
          this.error.set(this.extractError(err, 'No se pudo subir la portada WebP del video.'));
        }
      });
  }

  protected onDeleteVideo(videoId: string): void {
    const ministryId = this.contentMinistryId();
    if (!ministryId || !confirm('¿Eliminar este video devocional?')) {
      return;
    }

    this.savingVideo.set(true);
    this.api
      .deleteVideo(ministryId, videoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingVideo.set(false);
          this.loadVideos();
        },
        error: (err: unknown) => {
          this.savingVideo.set(false);
          this.error.set(this.extractError(err, 'No se pudo eliminar el video.'));
        }
      });
  }

  protected categoryLabel(category: CareGuideAdmin['category']): string {
    return CATEGORY_OPTIONS.find((c) => c.value === category)?.label ?? category;
  }

  protected statusLabel(status: CareGuideStatus): string {
    return status === 'Published' ? 'Publicada' : status === 'Draft' ? 'Borrador' : 'Archivada';
  }

  private extractError(err: unknown, fallback: string): string {
    const problem = err as Partial<ProblemDetailsError> | null;
    return problem && typeof problem.detail === 'string' && problem.detail.trim().length > 0
      ? problem.detail
      : fallback;
  }
}
