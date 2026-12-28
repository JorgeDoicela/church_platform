import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AboutHistoryContent } from '../models/about.models';

@Component({
  selector: 'app-about-history',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="history-layout">
      <div class="history-story">
        <div class="story-copy">
          <span class="public-eyebrow">{{ history().eyebrow }}</span>
          <h2 id="history-heading" class="public-heading story-heading">{{ history().heading }}</h2>
          <p class="story-lead">{{ history().lead }}</p>

          @for (paragraph of history().paragraphs; track paragraph) {
            <p class="story-paragraph">{{ paragraph }}</p>
          }
        </div>

        <div class="story-media">
          <figure class="media-frame primary-frame">
            <img
              [src]="history().imageUrl"
              [alt]="history().imageAlt"
              width="720"
              height="480"
              loading="lazy"
              decoding="async" />
          </figure>
          <figure class="media-frame secondary-frame">
            <img
              [src]="history().secondaryImageUrl"
              [alt]="history().secondaryImageAlt"
              width="720"
              height="420"
              loading="lazy"
              decoding="async" />
          </figure>
        </div>
      </div>

      <ol class="milestones-grid" aria-label="Hitos de nuestra historia">
        @for (milestone of history().milestones; track milestone.id; let idx = $index) {
          <li class="milestone-item">
            <div class="milestone-top">
              <span class="milestone-step mono">0{{ idx + 1 }}</span>
              <span class="milestone-period">{{ milestone.period }}</span>
            </div>
            <h3 class="milestone-title">{{ milestone.title }}</h3>
            <p class="milestone-description">{{ milestone.description }}</p>
          </li>
        }
      </ol>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .history-layout {
      display: flex;
      flex-direction: column;
      gap: clamp(3rem, 5.5vw, 4.5rem);
    }

    .history-story {
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
      gap: clamp(2rem, 4.5vw, 4rem);
      align-items: center;
    }

    .story-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      max-width: 58ch;
    }

    .story-heading {
      margin: 0;
    }

    .story-lead {
      margin: 0;
      font-size: clamp(1.02rem, 1.35vw, 1.15rem);
      font-weight: 500;
      line-height: 1.65;
      color: var(--text-primary);
    }

    .story-paragraph {
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.75;
      color: var(--text-secondary);
    }

    .story-media {
      display: grid;
      gap: var(--space-5);
    }

    .media-frame {
      margin: 0;
      overflow: hidden;
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-md);
      background-color: var(--surface-canvas);
    }

    .media-frame img {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
    }

    .secondary-frame img {
      aspect-ratio: 16 / 9;
    }

    .milestones-grid {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--space-6);
    }

    .milestone-item {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }

    .milestone-top {
      display: flex;
      align-items: baseline;
      gap: var(--space-2);
    }

    .milestone-step {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--accent-gold-text);
    }

    .milestone-period {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    .milestone-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.06rem;
      font-weight: 700;
      line-height: 1.3;
      color: var(--text-heading);
    }

    .milestone-description {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.65;
      color: var(--text-secondary);
    }

    @media (max-width: 1080px) {
      .milestones-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 900px) {
      .history-story {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 600px) {
      .milestones-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class AboutHistoryComponent {
  readonly history = input.required<AboutHistoryContent>();
}
