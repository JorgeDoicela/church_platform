import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  CATEGORY_OPTIONS,
  CareGuideCategory,
  CareVideoAdmin,
  ResolvedCareVideoUrl,
  SaveCareVideoPayload
} from '../models/pastoral-admin.models';

@Component({
  selector: 'app-care-videos-manager',
  standalone: true,
  imports: [FormsModule, EmptyStateComponent, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack">
      <div class="toolbar">
        @if (canManage()) {
          <button type="button" class="btn btn-primary btn-sm" (click)="startNew()">
            Agregar video devocional
          </button>
        }
      </div>

      @if (formOpen()) {
        <form class="card editor-card form-stack" (ngSubmit)="onSave()">
          <div class="editor-head">
            <h3 class="font-heading">{{ editingId() ? 'Editar video devocional' : 'Nuevo video devocional o de ayuda' }}</h3>
            <button type="button" class="btn btn-secondary btn-sm" (click)="closeForm()">Cerrar</button>
          </div>

          <div class="field">
            <label for="vid-url">Enlace del video (YouTube, Shorts, TikTok, Instagram, Facebook o Vimeo)</label>
            <div class="url-row">
              <input
                id="vid-url"
                name="videoUrl"
                type="url"
                class="input"
                required
                maxlength="1000"
                placeholder="https://www.youtube.com/shorts/... o https://www.tiktok.com/..."
                [ngModel]="videoUrl()"
                (ngModelChange)="videoUrl.set($event)" />
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                [disabled]="resolving() || !videoUrl().trim()"
                (click)="onResolveUrl()">
                @if (resolving()) { <app-loader size="xs" tone="inherit" /> }
                <span>Detectar enlace</span>
              </button>
            </div>
            @if (detectedHint()) {
              <span class="field-hint">{{ detectedHint() }}</span>
            }
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="vid-title">Título</label>
              <input id="vid-title" name="title" class="input" required maxlength="180" [ngModel]="title()" (ngModelChange)="title.set($event)" />
            </div>
            <div class="field">
              <label for="vid-category">Tema / Categoría</label>
              <select id="vid-category" name="category" class="input" [ngModel]="category()" (ngModelChange)="category.set($event)">
                @for (opt of categoryOptions; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>
          </div>

          <div class="field">
            <label for="vid-desc">Descripción breve (opcional)</label>
            <textarea id="vid-desc" name="description" class="input" rows="2" maxlength="600" [ngModel]="description()" (ngModelChange)="description.set($event)"></textarea>
          </div>

          <div class="grid-3">
            <div class="field">
              <label for="vid-speaker">Expositor / Ministerio (opcional)</label>
              <input id="vid-speaker" name="speakerName" class="input" maxlength="120" placeholder="Ej. Pastor Adrián Muñoz" [ngModel]="speakerName()" (ngModelChange)="speakerName.set($event)" />
            </div>
            <div class="field">
              <label for="vid-duration">Duración (opcional)</label>
              <input id="vid-duration" name="durationLabel" class="input" maxlength="32" placeholder="Ej. 1:30" [ngModel]="durationLabel()" (ngModelChange)="durationLabel.set($event)" />
            </div>
            <div class="field">
              <label for="vid-guide">Slug de guía relacionada (opcional)</label>
              <input id="vid-guide" name="relatedGuideSlug" class="input" maxlength="140" placeholder="ej. como-ser-salvo" [ngModel]="relatedGuideSlug()" (ngModelChange)="relatedGuideSlug.set($event)" />
            </div>
          </div>

          <div class="field">
            <label for="vid-thumb">URL de miniatura / portada (opcional, o sube WebP después de guardar)</label>
            <input id="vid-thumb" name="thumbnailUrl" class="input" maxlength="1000" [ngModel]="thumbnailUrl()" (ngModelChange)="thumbnailUrl.set($event)" />
          </div>

          <div class="grid-3">
            <div class="checkbox-row">
              <input id="vid-vertical" type="checkbox" [checked]="isVertical()" (change)="isVertical.set($any($event.target).checked)" />
              <label for="vid-vertical">Formato vertical (9:16)</label>
            </div>
            <div class="checkbox-row">
              <input id="vid-featured" type="checkbox" [checked]="isFeatured()" (change)="isFeatured.set($any($event.target).checked)" />
              <label for="vid-featured">Destacar primero</label>
            </div>
            <div class="checkbox-row">
              <input id="vid-active" type="checkbox" [checked]="isActive()" (change)="isActive.set($any($event.target).checked)" />
              <label for="vid-active">Visible en /ayuda</label>
            </div>
          </div>

          <div class="row-actions">
            <button type="submit" class="btn btn-primary btn-sm" [disabled]="saving()">
              @if (saving()) { <app-loader size="xs" tone="inherit" /> }
              <span>{{ editingId() ? 'Guardar cambios' : 'Publicar video' }}</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" (click)="closeForm()">Cancelar</button>
          </div>
        </form>
      }

      @if (videos().length === 0) {
        <app-empty-state
          title="Sin videos devocionales publicados"
          description="Agrega enlaces de YouTube, Shorts, TikTok, Instagram o Facebook para mostrarlos automáticamente en /ayuda." />
      } @else {
        <div class="card videos-list-card">
          @for (video of videos(); track video.id) {
            <div class="video-row">
              <div class="video-row-info">
                <div class="video-row-head">
                  <strong class="font-heading">{{ video.title }}</strong>
                  <span class="pill-tag">{{ video.platform }}</span>
                  <span class="pill-tag">{{ video.supportsEmbed ? 'Embebible' : 'Enlace externo' }}</span>
                  <span class="pill-tag">{{ video.isVertical ? '9:16' : '16:9' }}</span>
                  <span class="pill-tag" [class.is-published]="video.isActive">
                    {{ video.isActive ? 'Visible' : 'Oculto' }}
                  </span>
                </div>
                <p class="text-muted video-sub">{{ video.normalizedUrl }}</p>
              </div>

              @if (canManage() || canDelete()) {
                <div class="row-actions">
                  @if (canManage()) {
                    <label class="btn btn-secondary btn-sm upload-label">
                      <span>Subir portada</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        (change)="onFileSelected($event, video.id)" />
                    </label>
                    <button type="button" class="btn btn-secondary btn-sm" (click)="startEdit(video)">Editar</button>
                  }
                  @if (canDelete()) {
                    <button type="button" class="btn btn-secondary btn-sm" (click)="videoDeleted.emit(video.id)">Eliminar</button>
                  }
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .toolbar {
      display: flex;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .editor-card {
      padding: var(--space-6);
    }

    .editor-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-3);
    }

    .editor-head h3 {
      margin: 0;
    }

    .url-row {
      display: flex;
      gap: var(--space-2);
      align-items: center;
    }

    .url-row .input {
      flex: 1;
    }

    .field-hint {
      font-size: 0.82rem;
      color: var(--text-secondary);
    }

    .videos-list-card {
      padding: var(--space-2) var(--space-4);
    }

    .video-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-4);
      padding: var(--space-4) 0;
      border-bottom: 1px solid var(--border-subtle);
      flex-wrap: wrap;
    }

    .video-row:last-child {
      border-bottom: 0;
    }

    .video-row-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      flex: 1 1 320px;
    }

    .video-row-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
    }

    .video-sub {
      margin: 0;
      font-size: 0.82rem;
      word-break: break-all;
    }

    .row-actions {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .upload-label {
      cursor: pointer;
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
  `]
})
export class CareVideosManagerComponent {
  readonly videos = input<readonly CareVideoAdmin[]>([]);
  readonly canManage = input<boolean>(false);
  readonly canDelete = input<boolean>(false);
  readonly saving = input<boolean>(false);
  readonly resolving = input<boolean>(false);

  readonly resolveRequested = output<string>();
  readonly videoSaved = output<{ readonly videoId: string | null; readonly payload: SaveCareVideoPayload }>();
  readonly thumbnailUploaded = output<{ readonly videoId: string; readonly file: File }>();
  readonly videoDeleted = output<string>();

  protected readonly categoryOptions = CATEGORY_OPTIONS;
  protected readonly formOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly videoUrl = signal('');
  protected readonly title = signal('');
  protected readonly description = signal('');
  protected readonly category = signal<CareGuideCategory>('General');
  protected readonly relatedGuideSlug = signal('');
  protected readonly speakerName = signal('');
  protected readonly durationLabel = signal('');
  protected readonly thumbnailUrl = signal('');
  protected readonly isVertical = signal(false);
  protected readonly isFeatured = signal(false);
  protected readonly isActive = signal(true);
  protected readonly detectedHint = signal<string | null>(null);

  applyResolvedMetadata(meta: ResolvedCareVideoUrl): void {
    this.videoUrl.set(meta.normalizedUrl);
    if (!this.title().trim() && meta.suggestedTitle) {
      this.title.set(meta.suggestedTitle);
    }
    if (!this.speakerName().trim() && meta.suggestedAuthor) {
      this.speakerName.set(meta.suggestedAuthor);
    }
    if (!this.thumbnailUrl().trim() && meta.suggestedThumbnailUrl) {
      this.thumbnailUrl.set(meta.suggestedThumbnailUrl);
    }
    this.isVertical.set(meta.isVertical);
    this.detectedHint.set(
      `Detectado: ${meta.platform} · ${meta.supportsEmbed ? 'Se reproducirá embebido en /ayuda' : 'Abrirá en la red social'} · ${meta.isVertical ? 'Vertical 9:16' : 'Horizontal 16:9'}`
    );
  }

  protected startNew(): void {
    this.editingId.set(null);
    this.videoUrl.set('');
    this.title.set('');
    this.description.set('');
    this.category.set('General');
    this.relatedGuideSlug.set('');
    this.speakerName.set('');
    this.durationLabel.set('');
    this.thumbnailUrl.set('');
    this.isVertical.set(false);
    this.isFeatured.set(false);
    this.isActive.set(true);
    this.detectedHint.set(null);
    this.formOpen.set(true);
  }

  protected startEdit(video: CareVideoAdmin): void {
    this.editingId.set(video.id);
    this.videoUrl.set(video.originalUrl);
    this.title.set(video.title);
    this.description.set(video.description ?? '');
    this.category.set(video.category);
    this.relatedGuideSlug.set(video.relatedGuideSlug ?? '');
    this.speakerName.set(video.speakerName ?? '');
    this.durationLabel.set(video.durationLabel ?? '');
    this.thumbnailUrl.set(video.thumbnailUrl ?? '');
    this.isVertical.set(video.isVertical);
    this.isFeatured.set(video.isFeatured);
    this.isActive.set(video.isActive);
    this.detectedHint.set(null);
    this.formOpen.set(true);
  }

  protected closeForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  protected onResolveUrl(): void {
    const raw = this.videoUrl().trim();
    if (raw) {
      this.resolveRequested.emit(raw);
    }
  }

  protected onSave(): void {
    this.videoSaved.emit({
      videoId: this.editingId(),
      payload: {
        title: this.title().trim(),
        description: this.description().trim() || null,
        category: this.category(),
        relatedGuideSlug: this.relatedGuideSlug().trim() || null,
        videoUrl: this.videoUrl().trim(),
        isVerticalOverride: this.isVertical(),
        thumbnailUrl: this.thumbnailUrl().trim() || null,
        speakerName: this.speakerName().trim() || null,
        durationLabel: this.durationLabel().trim() || null,
        isFeatured: this.isFeatured(),
        isActive: this.isActive(),
        displayOrder: null
      }
    });
    this.closeForm();
  }

  protected onFileSelected(event: Event, videoId: string): void {
    const inputEl = event.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0];
    if (file) {
      this.thumbnailUploaded.emit({ videoId, file });
      inputEl.value = '';
    }
  }
}
