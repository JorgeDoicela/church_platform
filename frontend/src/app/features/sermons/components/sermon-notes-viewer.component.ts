import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { parseSermonNotes } from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-notes-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="notes-layout">
      @if (keyQuote()) {
        <figure class="editorial-quote">
          <span class="public-eyebrow">FRASE DESTACADA</span>
          <blockquote class="quote-text">“{{ keyQuote() }}”</blockquote>
        </figure>
      }

      @if (blocks().length > 0 || studyGuideUrl()) {
        <section class="notes-article" aria-labelledby="sermon-notes-heading">
          <div class="notes-header">
            <div class="notes-title-group">
              <span class="public-eyebrow">BOSQUEJO Y ESTUDIO</span>
              <h2 id="sermon-notes-heading" class="notes-heading">Notas del sermón</h2>
            </div>

            @if (studyGuideUrl(); as guideUrl) {
              <a
                class="btn btn-secondary btn-sm"
                [href]="guideUrl"
                target="_blank"
                rel="noopener noreferrer">
                Descargar guía de estudio
              </a>
            }
          </div>

          @if (blocks().length > 0) {
            <div class="notes-body">
              @for (block of blocks(); track $index) {
                @switch (block.kind) {
                  @case ('heading') {
                    <h3 class="note-h1">{{ block.text }}</h3>
                  }
                  @case ('subheading') {
                    <h4 class="note-h2">{{ block.text }}</h4>
                  }
                  @case ('bullet') {
                    <p class="note-bullet">
                      <span class="bullet-dash" aria-hidden="true">—</span>
                      <span>{{ block.text }}</span>
                    </p>
                  }
                  @case ('quote') {
                    <p class="note-quote">{{ block.text }}</p>
                  }
                  @default {
                    <p class="note-p">{{ block.text }}</p>
                  }
                }
              }
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .notes-layout {
      display: flex;
      flex-direction: column;
      gap: clamp(2.5rem, 4.5vw, 3.75rem);
    }

    .editorial-quote {
      margin: 0;
      padding: clamp(2rem, 4vw, 3rem) var(--space-4);
      max-width: 820px;
      margin-inline: auto;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
    }

    .quote-text {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.45rem, 2.6vw, 2.1rem);
      font-weight: 700;
      line-height: 1.3;
      letter-spacing: -0.02em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .notes-article {
      max-width: 820px;
      width: 100%;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .notes-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
      padding-bottom: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
    }

    .notes-title-group {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .notes-heading {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.35rem, 2vw, 1.65rem);
      font-weight: 700;
      letter-spacing: var(--tracking-heading);
      color: var(--text-heading);
    }

    .notes-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .note-h1 {
      margin: var(--space-3) 0 0;
      font-family: var(--font-heading);
      font-size: 1.2rem;
      font-weight: 700;
      color: var(--text-heading);
    }

    .note-h2 {
      margin: var(--space-2) 0 0;
      font-family: var(--font-heading);
      font-size: 1.02rem;
      font-weight: 600;
      color: var(--accent-primary);
    }

    .note-p {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.8;
      font-size: 1rem;
    }

    .note-bullet {
      margin: 0;
      display: flex;
      align-items: baseline;
      gap: var(--space-3);
      color: var(--text-secondary);
      line-height: 1.75;
      font-size: 0.98rem;
    }

    .bullet-dash {
      color: var(--accent-gold-text);
      font-weight: 700;
      flex-shrink: 0;
    }

    .note-quote {
      margin: var(--space-2) 0;
      background-color: var(--surface-canvas);
      border-radius: var(--radius-lg);
      padding: var(--space-5);
      color: var(--text-primary);
      font-style: italic;
      line-height: 1.75;
      font-size: 1rem;
    }
  `]
})
export class SermonNotesViewerComponent {
  readonly keyQuote = input<string>('');
  readonly notesMarkdown = input<string>('');
  readonly studyGuideUrl = input<string | null>(null);

  protected readonly blocks = computed(() => parseSermonNotes(this.notesMarkdown()));
}
