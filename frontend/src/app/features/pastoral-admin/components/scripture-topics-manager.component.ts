import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  SaveScriptureCardPayload,
  SaveScriptureTopicPayload,
  ScriptureCardAdmin,
  ScriptureTopicAdmin
} from '../models/pastoral-admin.models';

@Component({
  selector: 'app-scripture-topics-manager',
  standalone: true,
  imports: [FormsModule, EmptyStateComponent, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="manager-layout">
      <div class="card topics-col stack">
        <div class="col-head">
          <h3 class="font-heading">Temas ({{ topics().length }})</h3>
          @if (canManage()) {
            <button type="button" class="btn btn-primary btn-sm" (click)="startNewTopic()">
              Nuevo tema
            </button>
          }
        </div>

        @if (topicFormOpen()) {
          <form class="form-stack sub-form" (ngSubmit)="onSaveTopic()">
            <div class="field">
              <label for="topic-label">Nombre del tema</label>
              <input id="topic-label" name="label" class="input" required maxlength="100" [ngModel]="topicLabel()" (ngModelChange)="topicLabel.set($event)" />
            </div>
            <div class="field">
              <label for="topic-intro">Descripción breve</label>
              <textarea id="topic-intro" name="intro" class="input" rows="2" required maxlength="400" [ngModel]="topicIntro()" (ngModelChange)="topicIntro.set($event)"></textarea>
            </div>
            <div class="field">
              <label for="topic-guide">Slug de guía relacionada (opcional)</label>
              <input id="topic-guide" name="relatedGuideSlug" class="input" maxlength="140" placeholder="ej. cuando-atraviesas-depresion" [ngModel]="topicGuideSlug()" (ngModelChange)="topicGuideSlug.set($event)" />
            </div>
            <div class="checkbox-row">
              <input id="topic-active" type="checkbox" [checked]="topicActive()" (change)="topicActive.set($any($event.target).checked)" />
              <label for="topic-active">Visible en /ayuda</label>
            </div>
            <div class="row-actions">
              <button type="submit" class="btn btn-primary btn-sm" [disabled]="saving()">
                @if (saving()) { <app-loader size="xs" tone="inherit" /> }
                <span>{{ editingTopicId() ? 'Guardar' : 'Crear' }}</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" (click)="closeTopicForm()">Cancelar</button>
            </div>
          </form>
        }

        @if (topics().length === 0) {
          <app-empty-state title="Sin temas" description="Crea el primer tema de versículos." />
        } @else {
          <div class="topics-list">
            @for (topic of topics(); track topic.id) {
              <div class="topic-row" [class.is-selected]="selectedTopic()?.id === topic.id">
                <button type="button" class="topic-select" (click)="selectTopic(topic.id)">
                  <strong class="font-heading">{{ topic.label }}</strong>
                  <span class="text-muted">{{ topic.cards.length }} tarjetas · {{ topic.isActive ? 'Activo' : 'Oculto' }}</span>
                </button>
                @if (canManage() || canDelete()) {
                  <div class="row-actions">
                    @if (canManage()) {
                      <button type="button" class="btn btn-secondary btn-sm" (click)="startEditTopic(topic)">Editar</button>
                    }
                    @if (canDelete()) {
                      <button type="button" class="btn btn-secondary btn-sm" (click)="topicDeleted.emit(topic.id)">Eliminar</button>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      </div>

      <div class="card cards-col stack">
        @if (selectedTopic(); as current) {
          <div class="col-head">
            <div>
              <p class="eyebrow">Tarjetas 3D del tema</p>
              <h3 class="font-heading">{{ current.label }}</h3>
            </div>
            @if (canManage()) {
              <button type="button" class="btn btn-primary btn-sm" (click)="startNewCard()">
                Nueva tarjeta
              </button>
            }
          </div>

          @if (cardFormOpen()) {
            <form class="form-stack sub-form" (ngSubmit)="onSaveCard(current.id)">
              <div class="grid-2">
                <div class="field">
                  <label for="card-ref">Cita bíblica (RVR1960)</label>
                  <input id="card-ref" name="reference" class="input" required maxlength="120" placeholder="Ej. Salmo 34:18" [ngModel]="cardRef()" (ngModelChange)="cardRef.set($event)" />
                </div>
                <div class="field">
                  <label for="card-order">Orden</label>
                  <input id="card-order" name="order" type="number" min="0" class="input" [ngModel]="cardOrder()" (ngModelChange)="cardOrder.set(+$event)" />
                </div>
              </div>
              <div class="field">
                <label for="card-text">Texto del versículo (cara frontal)</label>
                <textarea id="card-text" name="verseText" class="input" rows="3" required maxlength="1200" [ngModel]="cardText()" (ngModelChange)="cardText.set($event)"></textarea>
              </div>
              <div class="field">
                <label for="card-reflection">Para hoy (reflexión breve al girar)</label>
                <textarea id="card-reflection" name="reflection" class="input" rows="2" required maxlength="600" [ngModel]="cardReflection()" (ngModelChange)="cardReflection.set($event)"></textarea>
              </div>
              <div class="field">
                <label for="card-prayer">Oración breve (al girar)</label>
                <textarea id="card-prayer" name="prayer" class="input" rows="2" required maxlength="600" [ngModel]="cardPrayer()" (ngModelChange)="cardPrayer.set($event)"></textarea>
              </div>
              <div class="checkbox-row">
                <input id="card-active" type="checkbox" [checked]="cardActive()" (change)="cardActive.set($any($event.target).checked)" />
                <label for="card-active">Tarjeta activa en /ayuda</label>
              </div>
              <div class="row-actions">
                <button type="submit" class="btn btn-primary btn-sm" [disabled]="saving()">
                  @if (saving()) { <app-loader size="xs" tone="inherit" /> }
                  <span>{{ editingCardId() ? 'Guardar tarjeta' : 'Agregar tarjeta' }}</span>
                </button>
                <button type="button" class="btn btn-secondary btn-sm" (click)="closeCardForm()">Cancelar</button>
              </div>
            </form>
          }

          @if (current.cards.length === 0) {
            <app-empty-state title="Sin tarjetas aún" description="Agrega versículos con su reflexión y oración breve." />
          } @else {
            <div class="cards-list">
              @for (card of current.cards; track card.id) {
                <div class="card-row">
                  <div class="card-row-copy">
                    <strong class="font-heading">{{ card.reference }} {{ card.isActive ? '' : '(Oculta)' }}</strong>
                    <p class="verse-preview">“{{ card.verseText }}”</p>
                    <p class="text-muted"><strong>Para hoy:</strong> {{ card.reflection }}</p>
                    <p class="text-muted"><strong>Oración:</strong> {{ card.prayer }}</p>
                  </div>
                  @if (canManage() || canDelete()) {
                    <div class="row-actions">
                      @if (canManage()) {
                        <button type="button" class="btn btn-secondary btn-sm" (click)="startEditCard(card)">Editar</button>
                      }
                      @if (canDelete()) {
                        <button type="button" class="btn btn-secondary btn-sm" (click)="cardDeleted.emit({ topicId: current.id, cardId: card.id })">Eliminar</button>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          }
        } @else {
          <app-empty-state title="Selecciona un tema" description="Elige un tema a la izquierda para administrar sus tarjetas 3D." />
        }
      </div>
    </div>
  `,
  styles: [`
    .manager-layout {
      display: grid;
      grid-template-columns: minmax(280px, 0.85fr) minmax(0, 1.35fr);
      gap: var(--space-5);
      align-items: start;
    }

    .topics-col,
    .cards-col {
      padding: var(--space-5);
    }

    .col-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .col-head h3 {
      margin: 0;
    }

    .sub-form {
      padding: var(--space-4);
      border-radius: var(--radius-md);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
    }

    .topics-list,
    .cards-list {
      display: flex;
      flex-direction: column;
    }

    .topic-row,
    .card-row {
      padding: var(--space-3) 0;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .topic-row.is-selected {
      background-color: var(--accent-soft);
      padding-inline: var(--space-3);
      border-radius: var(--radius-md);
    }

    .topic-select {
      appearance: none;
      border: 0;
      background: transparent;
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      padding: 0;
      color: var(--text-primary);
    }

    .card-row-copy {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .card-row-copy p {
      margin: 0;
      font-size: 0.88rem;
      line-height: 1.5;
    }

    .verse-preview {
      font-style: italic;
      color: var(--text-primary);
    }

    .row-actions {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    @media (max-width: 960px) {
      .manager-layout {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class ScriptureTopicsManagerComponent {
  readonly topics = input<readonly ScriptureTopicAdmin[]>([]);
  readonly canManage = input<boolean>(false);
  readonly canDelete = input<boolean>(false);
  readonly saving = input<boolean>(false);

  readonly topicSaved = output<{ readonly topicId: string | null; readonly payload: SaveScriptureTopicPayload }>();
  readonly topicDeleted = output<string>();
  readonly cardSaved = output<{
    readonly topicId: string;
    readonly cardId: string | null;
    readonly payload: SaveScriptureCardPayload;
  }>();
  readonly cardDeleted = output<{ readonly topicId: string; readonly cardId: string }>();

  protected readonly selectedTopicId = signal<string | null>(null);
  protected readonly selectedTopic = computed<ScriptureTopicAdmin | null>(() => {
    const list = this.topics();
    if (list.length === 0) {
      return null;
    }
    return list.find((t) => t.id === this.selectedTopicId()) ?? list[0];
  });

  protected readonly topicFormOpen = signal(false);
  protected readonly editingTopicId = signal<string | null>(null);
  protected readonly topicLabel = signal('');
  protected readonly topicIntro = signal('');
  protected readonly topicGuideSlug = signal('');
  protected readonly topicActive = signal(true);

  protected readonly cardFormOpen = signal(false);
  protected readonly editingCardId = signal<string | null>(null);
  protected readonly cardRef = signal('');
  protected readonly cardText = signal('');
  protected readonly cardReflection = signal('');
  protected readonly cardPrayer = signal('');
  protected readonly cardActive = signal(true);
  protected readonly cardOrder = signal(0);

  constructor() {
    effect(() => {
      const list = this.topics();
      if (list.length > 0 && !list.some((t) => t.id === this.selectedTopicId())) {
        this.selectedTopicId.set(list[0].id);
      }
    });
  }

  protected selectTopic(id: string): void {
    this.selectedTopicId.set(id);
    this.closeCardForm();
  }

  protected startNewTopic(): void {
    this.editingTopicId.set(null);
    this.topicLabel.set('');
    this.topicIntro.set('');
    this.topicGuideSlug.set('');
    this.topicActive.set(true);
    this.topicFormOpen.set(true);
  }

  protected startEditTopic(topic: ScriptureTopicAdmin): void {
    this.editingTopicId.set(topic.id);
    this.topicLabel.set(topic.label);
    this.topicIntro.set(topic.intro);
    this.topicGuideSlug.set(topic.relatedGuideSlug ?? '');
    this.topicActive.set(topic.isActive);
    this.topicFormOpen.set(true);
  }

  protected closeTopicForm(): void {
    this.topicFormOpen.set(false);
    this.editingTopicId.set(null);
  }

  protected onSaveTopic(): void {
    this.topicSaved.emit({
      topicId: this.editingTopicId(),
      payload: {
        slug: null,
        label: this.topicLabel().trim(),
        intro: this.topicIntro().trim(),
        relatedGuideSlug: this.topicGuideSlug().trim() || null,
        isActive: this.topicActive(),
        displayOrder: null
      }
    });
    this.closeTopicForm();
  }

  protected startNewCard(): void {
    this.editingCardId.set(null);
    this.cardRef.set('');
    this.cardText.set('');
    this.cardReflection.set('');
    this.cardPrayer.set('');
    this.cardActive.set(true);
    this.cardOrder.set(this.selectedTopic()?.cards.length ?? 0);
    this.cardFormOpen.set(true);
  }

  protected startEditCard(card: ScriptureCardAdmin): void {
    this.editingCardId.set(card.id);
    this.cardRef.set(card.reference);
    this.cardText.set(card.verseText);
    this.cardReflection.set(card.reflection);
    this.cardPrayer.set(card.prayer);
    this.cardActive.set(card.isActive);
    this.cardOrder.set(card.displayOrder);
    this.cardFormOpen.set(true);
  }

  protected closeCardForm(): void {
    this.cardFormOpen.set(false);
    this.editingCardId.set(null);
  }

  protected onSaveCard(topicId: string): void {
    this.cardSaved.emit({
      topicId,
      cardId: this.editingCardId(),
      payload: {
        reference: this.cardRef().trim(),
        verseText: this.cardText().trim(),
        reflection: this.cardReflection().trim(),
        prayer: this.cardPrayer().trim(),
        isActive: this.cardActive(),
        displayOrder: this.cardOrder()
      }
    });
    this.closeCardForm();
  }
}
