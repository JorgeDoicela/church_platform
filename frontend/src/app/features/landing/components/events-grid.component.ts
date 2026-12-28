import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ChurchEventItem } from '../models/landing.models';

@Component({
  selector: 'app-events-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="events-grid grid-3">
      @for (event of events(); track event.id) {
        <article class="card event-card">
          <div class="event-media">
            <img
              class="event-image"
              [src]="event.imageUrl"
              [alt]="event.imageAlt"
              [style.object-position]="event.imagePosition ?? 'center 25%'"
              loading="lazy"
              decoding="async" />
          </div>

          <div class="event-body">
            <span class="event-date">{{ event.dateLabel }}</span>
            <h3 class="event-title">{{ event.title }}</h3>

            <ul class="event-meta">
              <li>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
                <span>{{ event.timeRange }}</span>
              </li>
              <li>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{{ event.location }}</span>
              </li>
            </ul>

            <p class="event-description">{{ event.description }}</p>
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    .events-grid {
      gap: var(--space-6);
    }

    .event-card {
      padding: 0;
      border-radius: var(--radius-xl);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: box-shadow var(--transition-fast);
    }

    .event-card:hover {
      box-shadow: var(--shadow-md);
    }

    .event-media {
      aspect-ratio: 16 / 9;
      background-color: var(--surface-sidebar);
      overflow: hidden;
    }

    .event-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .event-body {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      flex: 1;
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
      font-size: var(--text-card-title);
      font-weight: 700;
      line-height: 1.28;
      letter-spacing: var(--tracking-sub);
      color: var(--text-heading);
    }

    .event-meta {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .event-meta li {
      display: flex;
      align-items: flex-start;
      gap: var(--space-2);
      font-size: var(--text-sm);
      color: var(--text-secondary);
      line-height: 1.48;
    }

    .event-meta svg {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
      margin-top: 2px;
      color: var(--accent-gold-text);
    }

    .event-description {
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
        gap: var(--space-4);
      }

      .event-body {
        padding: var(--space-4);
        gap: var(--space-2);
      }

      .event-title {
        font-size: 1rem;
      }

      .event-meta li {
        font-size: 0.8rem;
      }

      .event-description {
        font-size: 0.84rem;
        line-height: 1.55;
      }
    }
  `]
})
export class EventsGridComponent {
  readonly events = input.required<readonly ChurchEventItem[]>();
}
