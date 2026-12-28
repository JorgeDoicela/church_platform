import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ChurchEventItem } from '../models/landing.models';

@Component({
  selector: 'app-events-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="events-grid grid-3">
      @for (event of events(); track event.id) {
        <article class="event-item">
          <div class="event-poster">
            <img
              class="event-image"
              [src]="event.imageUrl"
              [alt]="event.imageAlt"
              [style.object-position]="event.imagePosition ?? 'center 30%'"
              loading="lazy"
              decoding="async" />
            <div class="event-scrim" aria-hidden="true"></div>
          </div>

          <div class="event-copy">
            <span class="event-date">{{ event.dateLabel }}</span>
            <h3 class="event-title">{{ event.title }}</h3>
            <p class="event-meta">
              <span>{{ event.timeRange }}</span>
              <span aria-hidden="true">&middot;</span>
              <span>{{ event.location }}</span>
            </p>
            <p class="event-description">{{ event.description }}</p>
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    .events-grid {
      width: 100%;
      max-width: 1340px;
      margin-inline: auto;
      gap: clamp(1.5rem, 2.5vw, 2.25rem);
    }

    .event-item {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .event-poster {
      position: relative;
      aspect-ratio: 16 / 10;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-sm);
      border: 1px solid color-mix(in srgb, var(--border-subtle) 65%, transparent);
      transition: box-shadow 260ms ease;
    }

    .event-item:hover .event-poster {
      box-shadow: var(--shadow-md);
    }

    .event-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .event-item:hover .event-image {
      transform: scale(1.035);
    }

    .event-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.34) 0%,
        transparent 44%
      );
      opacity: 0.72;
      transition: opacity 260ms ease;
      pointer-events: none;
    }

    .event-item:hover .event-scrim {
      opacity: 0.42;
    }

    .event-copy {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      padding-inline: var(--space-1);
    }

    .event-date {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .event-title {
      margin: 0;
      font-size: clamp(1.12rem, 1.4vw, 1.32rem);
      font-weight: 700;
      line-height: 1.25;
      letter-spacing: var(--tracking-sub);
      color: var(--text-heading);
    }

    .event-meta {
      margin: 0;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--text-primary);
      opacity: 0.82;
      line-height: 1.45;
    }

    .event-description {
      margin: 0.15rem 0 0;
      font-size: var(--text-sm);
      font-weight: 400;
      color: var(--text-secondary);
      line-height: 1.6;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    @media (max-width: 640px) {
      .events-grid {
        gap: var(--space-6);
      }

      .event-item {
        gap: var(--space-3);
      }

      .event-poster {
        border-radius: var(--radius-lg);
      }

      .event-title {
        font-size: 1.05rem;
      }

      .event-meta,
      .event-description {
        font-size: 0.84rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .event-poster,
      .event-image,
      .event-scrim {
        transition: none;
      }

      .event-item:hover .event-image {
        transform: none;
      }
    }
  `]
})
export class EventsGridComponent {
  readonly events = input.required<readonly ChurchEventItem[]>();
}
