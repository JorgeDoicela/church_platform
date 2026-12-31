import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  AnchorScripture,
  CATEGORY_OPTIONS,
  CareGuideAdmin,
  CareGuideCategory,
  CareGuideStatus,
  SaveCareGuidePayload
} from '../models/pastoral-admin.models';

@Component({
  selector: 'app-care-guide-editor',
  standalone: true,
  imports: [FormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="card editor-card form-stack" (ngSubmit)="onSave()">
      <div class="editor-head">
        <div>
          <p class="eyebrow">{{ guide() ? 'Editar guía' : 'Nueva guía pastoral' }}</p>
          <h3 class="font-heading">{{ guide() ? guide()!.title : 'Crear recurso bíblico de ayuda' }}</h3>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" (click)="cancelled.emit()">
          Cerrar
        </button>
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="guide-title">Título</label>
          <input
            id="guide-title"
            name="title"
            type="text"
            class="input"
            required
            maxlength="180"
            [ngModel]="title()"
            (ngModelChange)="title.set($event)" />
        </div>

        <div class="field">
          <label for="guide-slug">Slug URL (opcional, se genera automáticamente)</label>
          <input
            id="guide-slug"
            name="slug"
            type="text"
            class="input"
            maxlength="140"
            placeholder="ej. como-ser-salvo"
            [ngModel]="slug()"
            (ngModelChange)="slug.set($event)" />
        </div>
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="guide-category">Categoría</label>
          <select
            id="guide-category"
            name="category"
            class="input"
            [ngModel]="category()"
            (ngModelChange)="category.set($event)">
            @for (opt of categoryOptions; track opt.value) {
              <option [value]="opt.value">{{ opt.label }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label for="guide-status">Estado de publicación</label>
          <select
            id="guide-status"
            name="status"
            class="input"
            [ngModel]="status()"
            (ngModelChange)="status.set($event)">
            <option value="Draft">Borrador</option>
            <option value="Published">Publicada</option>
            <option value="Archived">Archivada</option>
          </select>
        </div>
      </div>

      <div class="field">
        <label for="guide-subtitle">Subtítulo (opcional)</label>
        <input
          id="guide-subtitle"
          name="subtitle"
          type="text"
          class="input"
          maxlength="240"
          [ngModel]="subtitle()"
          (ngModelChange)="subtitle.set($event)" />
      </div>

      <div class="field">
        <label for="guide-summary">Resumen breve (se muestra en tarjetas y buscador)</label>
        <textarea
          id="guide-summary"
          name="summary"
          class="input"
          rows="2"
          required
          maxlength="500"
          [ngModel]="summary()"
          (ngModelChange)="summary.set($event)"></textarea>
      </div>

      <div class="field">
        <label for="guide-content">Contenido bíblico y pastoral (Markdown)</label>
        <textarea
          id="guide-content"
          name="contentMarkdown"
          class="input mono-textarea"
          rows="10"
          required
          maxlength="20000"
          [ngModel]="contentMarkdown()"
          (ngModelChange)="contentMarkdown.set($event)"></textarea>
      </div>

      <div class="field">
        <label for="guide-scriptures">Versículos ancla (uno por línea con formato: Cita | Texto)</label>
        <textarea
          id="guide-scriptures"
          name="scripturesText"
          class="input"
          rows="4"
          placeholder="Salmo 34:18 | Cercano está Jehová a los quebrantados de corazón..."
          [ngModel]="scripturesText()"
          (ngModelChange)="scripturesText.set($event)"></textarea>
      </div>

      <div class="field">
        <label for="guide-prayer">Oración guiada (opcional)</label>
        <textarea
          id="guide-prayer"
          name="guidedPrayer"
          class="input"
          rows="3"
          maxlength="2500"
          [ngModel]="guidedPrayer()"
          (ngModelChange)="guidedPrayer.set($event)"></textarea>
      </div>

      <div class="grid-2">
        <div class="checkbox-row">
          <input
            id="guide-featured"
            type="checkbox"
            [checked]="isFeatured()"
            (change)="isFeatured.set($any($event.target).checked)" />
          <label for="guide-featured">Destacar en el bloque principal de /ayuda</label>
        </div>

        <div class="checkbox-row">
          <input
            id="guide-crisis"
            type="checkbox"
            [checked]="isCrisisTopic()"
            (change)="isCrisisTopic.set($any($event.target).checked)" />
          <label for="guide-crisis">Tema de crisis (mostrar aviso ECU 911 / MSP 171 opción 6)</label>
        </div>
      </div>

      <div class="editor-actions">
        <button type="submit" class="btn btn-primary" [disabled]="saving()">
          @if (saving()) {
            <app-loader size="xs" tone="inherit" />
            <span>Guardando...</span>
          } @else {
            <span>{{ guide() ? 'Guardar cambios' : 'Crear guía' }}</span>
          }
        </button>
        <button type="button" class="btn btn-secondary" [disabled]="saving()" (click)="cancelled.emit()">
          Cancelar
        </button>
      </div>
    </form>
  `,
  styles: [`
    .editor-card {
      padding: var(--space-6);
    }

    .editor-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-4);
    }

    .editor-head h3 {
      margin: var(--space-1) 0 0;
    }

    .mono-textarea {
      font-family: var(--font-mono);
      font-size: 0.88rem;
      line-height: 1.55;
    }

    .editor-actions {
      display: flex;
      gap: var(--space-3);
      flex-wrap: wrap;
    }
  `]
})
export class CareGuideEditorComponent {
  readonly guide = input<CareGuideAdmin | null>(null);
  readonly saving = input<boolean>(false);

  readonly saved = output<SaveCareGuidePayload>();
  readonly cancelled = output<void>();

  protected readonly categoryOptions = CATEGORY_OPTIONS;
  protected readonly title = signal('');
  protected readonly slug = signal('');
  protected readonly subtitle = signal('');
  protected readonly category = signal<CareGuideCategory>('General');
  protected readonly status = signal<CareGuideStatus>('Published');
  protected readonly summary = signal('');
  protected readonly contentMarkdown = signal('');
  protected readonly scripturesText = signal('');
  protected readonly guidedPrayer = signal('');
  protected readonly isFeatured = signal(false);
  protected readonly isCrisisTopic = signal(false);
  protected readonly displayOrder = signal(0);

  constructor() {
    effect(() => {
      const current = this.guide();
      if (!current) {
        this.title.set('');
        this.slug.set('');
        this.subtitle.set('');
        this.category.set('General');
        this.status.set('Published');
        this.summary.set('');
        this.contentMarkdown.set('');
        this.scripturesText.set('');
        this.guidedPrayer.set('');
        this.isFeatured.set(false);
        this.isCrisisTopic.set(false);
        this.displayOrder.set(0);
        return;
      }

      this.title.set(current.title);
      this.slug.set(current.slug);
      this.subtitle.set(current.subtitle ?? '');
      this.category.set(current.category);
      this.status.set(current.status);
      this.summary.set(current.summary);
      this.contentMarkdown.set(current.contentMarkdown);
      this.scripturesText.set(
        current.anchorScriptures.map((s) => `${s.reference} | ${s.text}`).join('\n')
      );
      this.guidedPrayer.set(current.guidedPrayer ?? '');
      this.isFeatured.set(current.isFeatured);
      this.isCrisisTopic.set(current.isCrisisTopic);
      this.displayOrder.set(current.displayOrder);
    });
  }

  protected onSave(): void {
    const scriptures = this.parseScriptures(this.scripturesText());
    this.saved.emit({
      slug: this.slug().trim() || null,
      title: this.title().trim(),
      subtitle: this.subtitle().trim() || null,
      category: this.category(),
      summary: this.summary().trim(),
      contentMarkdown: this.contentMarkdown().trim(),
      anchorScriptures: scriptures,
      guidedPrayer: this.guidedPrayer().trim() || null,
      relatedSermonIds: this.guide()?.relatedSermonIds ?? [],
      isFeatured: this.isFeatured(),
      isCrisisTopic: this.isCrisisTopic(),
      status: this.status(),
      displayOrder: this.displayOrder()
    });
  }

  private parseScriptures(raw: string): AnchorScripture[] {
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const sep = line.indexOf('|');
        if (sep === -1) {
          return null;
        }
        const reference = line.slice(0, sep).trim();
        const text = line.slice(sep + 1).trim();
        return reference && text ? { reference, text } : null;
      })
      .filter((item): item is AnchorScripture => item !== null);
  }
}
