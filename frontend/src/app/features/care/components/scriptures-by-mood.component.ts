import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SCRIPTURE_MOOD_TOPICS, MoodScriptureVerse, ScriptureMoodTopic } from '../data/scriptures-by-mood.data';

@Component({
  selector: 'app-scriptures-by-mood',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mood-shell stack-lg">
      <div class="public-section-header">
        <span class="public-eyebrow">LA PALABRA PARA CADA MOMENTO</span>
        <h2 id="mood-scriptures-heading" class="public-heading">Versículos según lo que estás viviendo</h2>
        <p class="public-subtitle">
          Elige cómo te sientes hoy para leer promesas de la Biblia (Reina-Valera 1960).
        </p>
      </div>

      <div class="mood-selector" role="tablist" aria-label="Versículos según cómo te sientes">
        @for (topic of topics; track topic.id) {
          <button
            type="button"
            role="tab"
            class="mood-pill"
            [class.is-active]="selectedId() === topic.id"
            [attr.aria-selected]="selectedId() === topic.id"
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

          <div class="verses-list">
            @for (verse of current.verses; track verse.reference) {
              <blockquote class="verse-item">
                <p class="verse-body">“{{ verse.text }}”</p>
                <footer class="verse-footer">
                  <span class="verse-ref">{{ verse.reference }} · RVR1960</span>
                  <button
                    type="button"
                    class="verse-copy"
                    (click)="copyVerse(verse)">
                    {{ copiedRef() === verse.reference ? 'Copiado' : 'Copiar' }}
                  </button>
                </footer>
              </blockquote>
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
  `,
  styles: [`
    :host {
      display: block;
    }

    .mood-shell {
      width: 100%;
      max-width: 1080px;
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
      color: var(--brand-white);
    }

    :host-context([data-theme='dark']) .mood-pill.is-active {
      color: var(--brand-navy);
    }

    .mood-panel {
      width: 100%;
      max-width: 920px;
      margin-inline: auto;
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

    .verses-list {
      border-top: 1px solid var(--border-subtle);
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0 clamp(2rem, 4vw, 3.5rem);
    }

    .verse-item {
      margin: 0;
      padding: var(--space-5) 0;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .verse-body {
      margin: 0;
      font-size: 1.02rem;
      font-style: italic;
      line-height: 1.7;
      color: var(--text-heading);
    }

    .verse-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .verse-ref {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .verse-copy {
      appearance: none;
      background: transparent;
      border: 0;
      padding: 0.2rem 0.4rem;
      font-family: var(--font-heading);
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--text-secondary);
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .verse-copy:hover {
      color: var(--text-heading);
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

    @media (max-width: 760px) {
      .verses-list {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class ScripturesByMoodComponent {
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly topics: readonly ScriptureMoodTopic[] = SCRIPTURE_MOOD_TOPICS;
  protected readonly selectedId = signal<string>(SCRIPTURE_MOOD_TOPICS[0].id);
  protected readonly copiedRef = signal<string | null>(null);

  protected readonly activeTopic = computed<ScriptureMoodTopic | undefined>(() =>
    this.topics.find((t) => t.id === this.selectedId()) ?? this.topics[0]
  );

  private copyTimer: ReturnType<typeof setTimeout> | null = null;

  protected selectTopic(id: string): void {
    this.selectedId.set(id);
  }

  protected copyVerse(verse: MoodScriptureVerse): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }

    const formatted = `“${verse.text}” — ${verse.reference} (RVR1960)`;
    navigator.clipboard.writeText(formatted).then(() => {
      this.copiedRef.set(verse.reference);
      if (this.copyTimer) {
        clearTimeout(this.copyTimer);
      }
      this.copyTimer = setTimeout(() => this.copiedRef.set(null), 2000);
    }).catch(() => {
      // Ignorar silenciosamente si el navegador bloquea el portapapeles
    });
  }
}
