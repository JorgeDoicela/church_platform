import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CreateFeaturedQuoteRequest,
  FeaturedQuoteItem,
  UpdateFeaturedQuoteRequest
} from '../models/communications.models';

@Component({
  selector: 'app-featured-quotes-panel',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="quotes-layout">
      <section class="card stack" aria-labelledby="quote-form-heading">
        <div>
          <h2 id="quote-form-heading" class="panel-title">
            {{ editingId() ? 'Editar frase destacada' : 'Nueva frase para la portada' }}
          </h2>
          <p class="panel-description">
            Controla el titular, la cita y la atribución que se muestran en la sección animada de la landing pública.
          </p>
        </div>

        <form class="form-stack" (ngSubmit)="submit()">
          <div class="field">
            <label for="quote-heading">Titular breve (máx. 80 caracteres)</label>
            <input
              id="quote-heading"
              name="heading"
              type="text"
              maxlength="80"
              required
              placeholder="Ej. Gracia que preserva."
              [ngModel]="heading()"
              (ngModelChange)="heading.set($event)" />
          </div>

          <div class="field">
            <label for="quote-text">Frase o cita bíblica (máx. 500 caracteres)</label>
            <textarea
              id="quote-text"
              name="quoteText"
              rows="4"
              maxlength="500"
              required
              placeholder="Escribe la frase o versículo que aparecerá al hacer scroll..."
              [ngModel]="quoteText()"
              (ngModelChange)="quoteText.set($event)"></textarea>
          </div>

          <div class="field">
            <label for="quote-attribution">Atribución o referencia (máx. 120 caracteres)</label>
            <input
              id="quote-attribution"
              name="attribution"
              type="text"
              maxlength="120"
              required
              placeholder="Ej. Enseñanza Dominical · 2 Corintios 12:9"
              [ngModel]="attribution()"
              (ngModelChange)="attribution.set($event)" />
          </div>

          <label class="checkbox-row">
            <input
              type="checkbox"
              name="isActive"
              [ngModel]="isActive()"
              (ngModelChange)="isActive.set($event)" />
            <span>Mostrar inmediatamente como frase activa en la portada</span>
          </label>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" [disabled]="saving() || !isValid()">
              {{ saving() ? 'Guardando...' : editingId() ? 'Guardar cambios' : 'Crear frase' }}
            </button>
            @if (editingId()) {
              <button type="button" class="btn btn-secondary" (click)="resetForm()">Cancelar edición</button>
            }
          </div>
        </form>
      </section>

      <section class="card stack" aria-labelledby="quotes-list-heading">
        <div>
          <h2 id="quotes-list-heading" class="panel-title">Biblioteca de frases</h2>
          <p class="panel-description">
            Activa cualquier frase con un clic para actualizar la landing al instante.
          </p>
        </div>

        @if (quotes().length === 0) {
          <div class="empty-state-box">
            <h3 class="empty-state-title">Sin frases registradas</h3>
            <p class="empty-state-description">Crea la primera frase destacada usando el formulario.</p>
          </div>
        } @else {
          <div class="stack-sm">
            @for (item of quotes(); track item.id) {
              <article class="quote-row" [class.is-active]="item.isActive">
                <div class="quote-row-copy">
                  <div class="quote-row-head">
                    <strong class="quote-row-title font-heading">{{ item.heading }}</strong>
                    @if (item.isActive) {
                      <span class="active-indicator font-heading">Activa en portada</span>
                    }
                  </div>
                  <p class="quote-row-text">“{{ item.quoteText }}”</p>
                  <span class="quote-row-author">— {{ item.attribution }}</span>
                </div>

                <div class="quote-row-actions">
                  @if (!item.isActive) {
                    <button
                      type="button"
                      class="btn btn-primary btn-sm"
                      [disabled]="saving()"
                      (click)="activateQuote.emit(item.id)">
                      Activar
                    </button>
                  }
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="saving()"
                    (click)="startEdit(item)">
                    Editar
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-danger-subtle"
                    [disabled]="saving()"
                    (click)="deleteQuote.emit(item.id)">
                    Eliminar
                  </button>
                </div>
              </article>
            }
          </div>
        }
      </section>
    </div>
  `,
  styles: [`
    .quotes-layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
      gap: var(--space-5);
      align-items: start;
    }

    .form-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .quote-row {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      padding: var(--space-4);
      border-radius: var(--radius-md);
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
    }

    .quote-row.is-active {
      border-color: var(--accent-primary);
      background-color: color-mix(in srgb, var(--accent-soft) 35%, var(--surface-card));
    }

    .active-indicator {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--status-success-text);
    }

    .quote-row-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .quote-row-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .quote-row-title {
      font-size: 1rem;
      color: var(--text-primary);
    }

    .quote-row-text {
      margin: 0;
      font-size: 0.9rem;
      line-height: 1.55;
      color: var(--text-secondary);
    }

    .quote-row-author {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .quote-row-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .btn-danger-subtle {
      background: transparent;
      border-color: var(--border-strong);
      color: var(--status-danger-text);
    }

    .btn-danger-subtle:hover:not(:disabled) {
      background-color: var(--status-danger-bg);
      border-color: var(--status-danger-text);
    }

    @media (max-width: 960px) {
      .quotes-layout {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class FeaturedQuotesPanelComponent {
  readonly quotes = input.required<readonly FeaturedQuoteItem[]>();
  readonly saving = input(false);

  readonly createQuote = output<CreateFeaturedQuoteRequest>();
  readonly updateQuote = output<{ id: string; request: UpdateFeaturedQuoteRequest }>();
  readonly activateQuote = output<string>();
  readonly deleteQuote = output<string>();

  protected readonly editingId = signal<string | null>(null);
  protected readonly heading = signal('');
  protected readonly quoteText = signal('');
  protected readonly attribution = signal('');
  protected readonly isActive = signal(true);

  protected readonly isValid = computed(
    () =>
      this.heading().trim().length > 0 &&
      this.quoteText().trim().length > 0 &&
      this.attribution().trim().length > 0
  );

  protected startEdit(item: FeaturedQuoteItem): void {
    this.editingId.set(item.id);
    this.heading.set(item.heading);
    this.quoteText.set(item.quoteText);
    this.attribution.set(item.attribution);
    this.isActive.set(item.isActive);
  }

  protected resetForm(): void {
    this.editingId.set(null);
    this.heading.set('');
    this.quoteText.set('');
    this.attribution.set('');
    this.isActive.set(true);
  }

  protected submit(): void {
    if (!this.isValid() || this.saving()) {
      return;
    }

    const payload = {
      heading: this.heading().trim(),
      quoteText: this.quoteText().trim(),
      attribution: this.attribution().trim(),
      isActive: this.isActive()
    };

    const currentId = this.editingId();
    if (currentId) {
      this.updateQuote.emit({ id: currentId, request: payload });
    } else {
      this.createQuote.emit(payload);
    }
    this.resetForm();
  }
}
