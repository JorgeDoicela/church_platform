import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { VisitPageContent } from '../models/visit.models';
import { NextServiceOccurrence } from '../utils/visit-schedule.util';

@Component({
  selector: 'app-visit-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="visit-hero public-section-white" aria-labelledby="visit-page-heading">
      <div class="public-container hero-stack">
        <header class="hero-header">
          @if (nextService(); as next) {
            <span class="public-eyebrow">
              PRÓXIMA REUNIÓN · {{ next.relativeLabel }} · {{ next.schedule.dayLabel }} {{ next.schedule.timeLabel }}
            </span>
          } @else {
            <span class="public-eyebrow">{{ content().heroEyebrow }}</span>
          }

          <h1 id="visit-page-heading" class="hero-title">{{ content().heroTitle }}</h1>
          <p class="hero-subtitle">{{ content().addressFull }}</p>

          <div class="hero-actions">
            <a
              class="btn btn-primary"
              [href]="content().googleDirectionsUrl"
              target="_blank"
              rel="noopener noreferrer">
              <span>Cómo llegar</span>
              <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </a>

            <button type="button" class="btn btn-secondary" (click)="copyAddressRequested.emit()">
              <span>{{ addressCopied() ? 'Dirección copiada' : 'Copiar dirección' }}</span>
            </button>
          </div>
        </header>

        <figure class="hero-media">
          <img
            class="hero-photo"
            [src]="content().heroImageUrl"
            [alt]="content().heroImageAlt"
            width="1600"
            height="900"
            fetchpriority="high"
            decoding="async" />
        </figure>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }

    .visit-hero {
      padding: clamp(2.75rem, 5.5vw, 4.75rem) var(--public-section-x) clamp(3rem, 5.5vw, 4.75rem);
    }

    .hero-stack {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: clamp(2rem, 4vw, 3.25rem);
    }

    .hero-header {
      max-width: 820px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
    }

    .hero-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(2.1rem, 4.1vw, 3.5rem);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: -0.03em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .hero-subtitle {
      margin: 0;
      max-width: 54ch;
      font-size: var(--text-lead);
      line-height: 1.62;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    .hero-actions {
      margin-top: var(--space-2);
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
    }

    .btn-arrow {
      width: 16px;
      height: 16px;
    }

    .hero-media {
      margin: 0;
      width: 100%;
      aspect-ratio: 21 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-canvas);
      box-shadow: var(--shadow-md);
    }

    .hero-photo {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 42%;
    }

    @media (max-width: 768px) {
      .hero-media {
        aspect-ratio: 16 / 10;
        border-radius: var(--radius-lg);
      }
    }
  `]
})
export class VisitHeroComponent {
  readonly content = input.required<VisitPageContent>();
  readonly nextService = input<NextServiceOccurrence | null>(null);
  readonly addressCopied = input(false);

  readonly copyAddressRequested = output<void>();
}
