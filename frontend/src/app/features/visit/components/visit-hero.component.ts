import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { VisitPageContent } from '../models/visit.models';
import { NextServiceOccurrence } from '../utils/visit-schedule.util';

@Component({
  selector: 'app-visit-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="visit-hero" aria-labelledby="visit-page-heading">
      <header class="hero-header">
        @if (nextService(); as next) {
          <p class="hero-eyebrow">
            PRÓXIMA REUNIÓN &middot; {{ next.relativeLabel }} &middot; {{ next.schedule.dayLabel }} {{ next.schedule.timeLabel }}
          </p>
        } @else {
          <p class="hero-eyebrow">{{ content().heroEyebrow }}</p>
        }

        <h1 id="visit-page-heading" class="hero-title">{{ content().heroTitle }}</h1>
        <p class="hero-subtitle">{{ content().addressFull }}</p>

        <div class="hero-actions">
          <a
            class="btn btn-primary hero-cta"
            [href]="content().googleDirectionsUrl"
            target="_blank"
            rel="noopener noreferrer">
            <span>Cómo llegar</span>
            <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </a>

          <button type="button" class="btn btn-secondary hero-cta-secondary" (click)="copyAddressRequested.emit()">
            <span>{{ addressCopied() ? 'Dirección copiada' : 'Copiar dirección' }}</span>
          </button>
        </div>
      </header>

      <div class="hero-media" aria-hidden="true">
        <img
          class="hero-photo"
          [src]="content().heroImageUrl"
          [alt]="content().heroImageAlt"
          width="1600"
          height="900"
          fetchpriority="high"
          decoding="async" />
        <div class="hero-fade"></div>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }

    .visit-hero {
      position: relative;
      min-height: calc(100svh - var(--public-navbar-height, 48px));
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      background-color: var(--surface-card);
      color: var(--text-primary);
      overflow: hidden;
    }

    .hero-header {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 820px;
      padding: clamp(1.4rem, 3.4vh, 2.75rem) var(--public-section-x) 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }

    .hero-eyebrow {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(0.76rem, 0.92vw, 0.86rem);
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--accent-eyebrow);
    }

    .hero-title {
      margin: 0.4rem 0 0;
      font-family: var(--font-heading);
      font-size: clamp(2.05rem, 3.9vw, 3.45rem);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: -0.032em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .hero-subtitle {
      margin: 0.75rem 0 0;
      max-width: 54ch;
      font-family: var(--font-sans);
      font-size: clamp(0.94rem, 1.12vw, 1.06rem);
      line-height: 1.58;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    .hero-actions {
      margin-top: clamp(1rem, 2.2vh, 1.5rem);
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
    }

    .hero-cta,
    .hero-cta-secondary {
      min-height: 40px;
      padding: 0.52rem 1.35rem;
      font-size: 0.875rem;
    }

    .btn-arrow {
      width: 15px;
      height: 15px;
    }

    .hero-media {
      position: absolute;
      inset: 0;
      z-index: 0;
      pointer-events: none;
    }

    .hero-photo {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 56%;
      display: block;
    }

    .hero-fade {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to bottom,
        var(--surface-card) 0%,
        var(--surface-card) 22%,
        color-mix(in srgb, var(--surface-card) 86%, transparent) 34%,
        color-mix(in srgb, var(--surface-card) 28%, transparent) 48%,
        transparent 60%
      );
    }

    @media (max-width: 1024px) {
      .visit-hero {
        height: calc(100svh - var(--public-navbar-height, 48px));
        min-height: 540px;
      }

      .hero-header {
        flex: 0 0 auto;
        padding: clamp(1.5rem, 6svh, 4rem) var(--public-section-x) clamp(1.25rem, 3.5svh, 2.25rem);
        background-color: var(--surface-card);
      }

      .hero-media {
        position: relative;
        inset: auto;
        flex: 1 1 0;
        width: 100%;
        min-height: 220px;
      }

      .hero-photo {
        object-position: center 52%;
      }

      .hero-fade {
        top: -1px;
        background: linear-gradient(
          to bottom,
          var(--surface-card) 0%,
          var(--surface-card) 3%,
          color-mix(in srgb, var(--surface-card) 82%, transparent) 10%,
          color-mix(in srgb, var(--surface-card) 36%, transparent) 20%,
          transparent 32%
        );
      }
    }

    @media (max-width: 640px) {
      .hero-title {
        font-size: clamp(1.85rem, 7.6vw, 2.35rem);
      }
    }

    @media (max-width: 1024px) and (max-height: 560px) {
      .visit-hero {
        height: auto;
        min-height: calc(100svh - var(--public-navbar-height, 48px));
      }

      .hero-header {
        padding-top: 1.25rem;
        padding-bottom: 1rem;
      }

      .hero-media {
        min-height: 240px;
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
