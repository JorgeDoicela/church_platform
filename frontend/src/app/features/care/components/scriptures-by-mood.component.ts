import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicScriptureCard, PublicScriptureTopic } from '../models/care.models';

@Component({
  selector: 'app-scriptures-by-mood',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (topics().length > 0) {
      <div class="mood-shell stack-lg">
        <div class="public-section-header">
          <span class="public-eyebrow">LA PALABRA PARA CADA MOMENTO</span>
          <h2 id="mood-scriptures-heading" class="public-heading">Versículos según lo que estás viviendo</h2>
          <p class="public-subtitle">
            Elige cómo te sientes hoy y toca cualquier tarjeta para leer una reflexión práctica y una oración breve.
          </p>
        </div>

        <div class="mood-selector" role="tablist" aria-label="Versículos según cómo te sientes">
          @for (topic of topics(); track topic.id) {
            <button
              type="button"
              role="tab"
              class="mood-pill"
              [class.is-active]="activeTopic()?.id === topic.id"
              [attr.aria-selected]="activeTopic()?.id === topic.id"
              (click)="selectTopic(topic.id)">
              {{ topic.label }}
            </button>
          }
        </div>

        @if (activeTopic(); as current) {
          <div class="mood-panel" role="tabpanel">
            <div class="mood-panel-intro">
              <h3 class="mood-panel-title">{{ current.label }}</h3>
              <p class="mood-panel-desc">{{ current.intro }}</p>
            </div>

            <div class="flip-grid">
              @for (verse of current.verses; track verse.id) {
                <div
                  class="flip-card"
                  [class.is-flipped]="isFlipped(verse.id)"
                  role="button"
                  tabindex="0"
                  [attr.aria-pressed]="isFlipped(verse.id)"
                  [attr.aria-label]="isFlipped(verse.id) ? 'Volver al versículo ' + verse.reference : 'Girar tarjeta de ' + verse.reference + ' para reflexionar y orar'"
                  (click)="toggleFlip(verse.id)"
                  (keydown.enter)="toggleFlip(verse.id)"
                  (keydown.space)="onSpaceToggle($event, verse.id)">
                  <div class="flip-card-inner">
                    <div class="flip-face flip-front">
                      <div class="front-body">
                        <span class="verse-ref">{{ verse.reference }} · RVR1960</span>
                        <p class="verse-body">“{{ verse.text }}”</p>
                      </div>
                      <div class="face-footer">
                        <span class="flip-hint">
                          <span>Toca para reflexionar y orar</span>
                          <svg class="flip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                            <path d="M21 3v6h-6" />
                          </svg>
                        </span>
                      </div>
                    </div>

                    <div class="flip-face flip-back">
                      <div class="back-body">
                        <div class="back-block">
                          <span class="back-label">PARA HOY</span>
                          <p class="back-reflection">{{ verse.reflection }}</p>
                        </div>
                        <div class="back-block">
                          <span class="back-label">ORACIÓN BREVE</span>
                          <p class="back-prayer">“{{ verse.prayer }}”</p>
                        </div>
                      </div>
                      <div class="face-footer face-footer-back">
                        <button
                          type="button"
                          class="back-action"
                          (click)="copyVerse($event, verse)">
                          {{ copiedId() === verse.id ? 'Versículo copiado' : 'Copiar versículo' }}
                        </button>
                        <span class="back-return">Volver ↺</span>
                      </div>
                    </div>
                  </div>
                </div>
              }
            </div>

            @if (current.relatedGuideSlug) {
              <div class="mood-panel-footer">
                <a class="mood-guide-link" [routerLink]="['/ayuda', current.relatedGuideSlug]">
                  Leer guía completa sobre este tema →
                </a>
              </div>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
    }

    .mood-shell {
      width: 100%;
      max-width: 1120px;
      margin-inline: auto;
    }

    .mood-selector {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-2);
    }

    .mood-pill {
      appearance: none;
      border: 1px solid var(--border-subtle);
      background-color: transparent;
      color: var(--text-secondary);
      font-family: var(--font-heading);
      font-size: 0.86rem;
      font-weight: 600;
      padding: 0.55rem 1.15rem;
      border-radius: var(--radius-pill);
      cursor: pointer;
      transition:
        border-color var(--transition-fast),
        background-color var(--transition-fast),
        color var(--transition-fast);
    }

    .mood-pill:hover {
      border-color: var(--accent-primary);
      color: var(--text-heading);
    }

    .mood-pill.is-active {
      background-color: var(--accent-primary);
      border-color: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    .mood-panel {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .mood-panel-intro {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .mood-panel-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.25rem, 1.8vw, 1.5rem);
      font-weight: 700;
      color: var(--text-heading);
    }

    .mood-panel-desc {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.65;
      color: var(--text-secondary);
    }

    .flip-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-5);
    }

    .flip-card {
      perspective: 1200px;
      cursor: pointer;
      border-radius: var(--radius-lg);
      outline-offset: 4px;
    }

    .flip-card-inner {
      position: relative;
      display: grid;
      width: 100%;
      min-height: 270px;
      transform-style: preserve-3d;
      transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .flip-card.is-flipped .flip-card-inner {
      transform: rotateY(180deg);
    }

    .flip-face {
      grid-area: 1 / 1;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      border-radius: var(--radius-lg);
      padding: clamp(1.35rem, 2.5vw, 1.85rem);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: var(--space-4);
    }

    .flip-front {
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

    .flip-card:hover .flip-front {
      border-color: var(--border-strong);
      box-shadow: var(--shadow-sm);
    }

    .flip-back {
      transform: rotateY(180deg);
      background-color: var(--surface-canvas);
      color: var(--text-primary);
      border: 1px solid var(--border-strong);
      box-shadow: var(--shadow-sm);
    }

    :host-context([data-theme='dark']) .flip-back {
      background-color: var(--surface-elevated);
      border-color: var(--border-strong);
    }

    .front-body,
    .back-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .verse-ref,
    .back-label {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 700;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .verse-body {
      margin: 0;
      font-size: clamp(1rem, 1.2vw, 1.08rem);
      font-style: italic;
      line-height: 1.72;
      color: var(--text-heading);
    }

    .face-footer {
      padding-top: var(--space-3);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .flip-hint {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-family: var(--font-heading);
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-secondary);
      transition: color var(--transition-fast);
    }

    .flip-card:hover .flip-hint {
      color: var(--text-heading);
    }

    .flip-icon {
      width: 15px;
      height: 15px;
      flex-shrink: 0;
    }

    .back-block {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }

    .back-reflection {
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.65;
      color: var(--text-heading);
    }

    .back-prayer {
      margin: 0;
      font-size: 0.95rem;
      font-style: italic;
      line-height: 1.65;
      color: var(--text-secondary);
    }

    .back-action {
      appearance: none;
      background: transparent;
      border: 0;
      padding: 0;
      font-family: var(--font-heading);
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--text-heading);
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .back-action:hover {
      color: var(--accent-link);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .back-return {
      font-family: var(--font-heading);
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .mood-panel-footer {
      padding-top: var(--space-1);
    }

    .mood-guide-link {
      font-family: var(--font-heading);
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--text-heading);
      text-decoration: none;
      transition: color var(--transition-fast);
    }

    .mood-guide-link:hover {
      color: var(--accent-link);
    }

    @media (max-width: 820px) {
      .flip-grid {
        grid-template-columns: 1fr;
      }

      .flip-card-inner {
        min-height: 240px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .flip-card-inner {
        transition: none;
      }
    }
  `]
})
export class ScripturesByMoodComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly topics = input.required<readonly PublicScriptureTopic[]>();

  protected readonly selectedId = signal<string | null>(null);
  protected readonly flippedIds = signal<ReadonlySet<string>>(new Set());
  protected readonly copiedId = signal<string | null>(null);

  protected readonly activeTopic = computed<PublicScriptureTopic | null>(() => {
    const list = this.topics();
    if (list.length === 0) {
      return null;
    }
    const id = this.selectedId();
    return list.find((t) => t.id === id) ?? list[0];
  });

  private copyTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const list = this.topics();
      if (list.length > 0 && !list.some((t) => t.id === this.selectedId())) {
        this.selectedId.set(list[0].id);
        this.flippedIds.set(new Set());
      }
    });
  }

  protected selectTopic(id: string): void {
    this.selectedId.set(id);
    this.flippedIds.set(new Set());
  }

  protected isFlipped(cardId: string): boolean {
    return this.flippedIds().has(cardId);
  }

  protected toggleFlip(cardId: string): void {
    this.flippedIds.update((current) => {
      const next = new Set(current);
      if (next.has(cardId)) {
        next.delete(cardId);
      } else {
        next.add(cardId);
      }
      return next;
    });
  }

  protected onSpaceToggle(event: Event, cardId: string): void {
    event.preventDefault();
    this.toggleFlip(cardId);
  }

  protected copyVerse(event: Event, verse: PublicScriptureCard): void {
    event.stopPropagation();
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }

    const formatted = `“${verse.text}” — ${verse.reference} (RVR1960)`;
    navigator.clipboard
      .writeText(formatted)
      .then(() => {
        this.copiedId.set(verse.id);
        if (this.copyTimer) {
          clearTimeout(this.copyTimer);
        }
        this.copyTimer = setTimeout(() => this.copiedId.set(null), 2000);
      })
      .catch(() => {
        // Ignorar silenciosamente si el navegador bloquea el portapapeles
      });
  }
}
