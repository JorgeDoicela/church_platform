import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { VisitServiceSchedule } from '../models/visit.models';

@Component({
  selector: 'app-visit-schedules',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="schedules-grid">
      @for (item of schedules(); track item.id) {
        <article class="schedule-card" [class.is-next]="nextScheduleId() === item.id">
          <div class="schedule-header">
            <span class="schedule-day font-heading">
              {{ item.dayLabel }} &middot; {{ item.modalityLabel }}
            </span>
            @if (nextScheduleId() === item.id) {
              <span class="schedule-next font-heading">Próxima</span>
            }
          </div>

          <div class="schedule-time font-heading">{{ item.timeLabel }}</div>

          <h3 class="schedule-title">{{ item.title }}</h3>

          @if (item.description) {
            <p class="schedule-desc">{{ item.description }}</p>
          }

          @if (item.audienceNote) {
            <p class="schedule-note">{{ item.audienceNote }}</p>
          }

          <footer class="schedule-footer">
            <span class="schedule-loc">{{ item.location }}</span>
            @if (item.meetingUrl) {
              <a
                class="schedule-cal-link font-heading"
                [href]="item.meetingUrl"
                target="_blank"
                rel="noopener noreferrer">
                Enlace reunión &rarr;
              </a>
            }
          </footer>
        </article>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .schedules-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--space-5);
    }

    .schedule-card {
      background-color: var(--surface-card);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-sm);
      padding: clamp(1.6rem, 2.8vw, 2.25rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      transition: box-shadow var(--transition-fast);
    }

    .schedule-card:hover,
    .schedule-card.is-next {
      box-shadow: var(--shadow-md);
    }

    .schedule-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      min-height: 22px;
    }

    .schedule-day {
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .schedule-next {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent-link);
    }

    .schedule-time {
      font-size: clamp(1.45rem, 2.1vw, 1.85rem);
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--text-heading);
      line-height: 1.15;
    }

    .schedule-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.06rem;
      font-weight: 700;
      color: var(--text-heading);
    }

    .schedule-desc {
      margin: 0;
      font-size: 0.92rem;
      color: var(--text-secondary);
      line-height: 1.65;
      flex: 1;
    }

    .schedule-note {
      margin: 0;
      font-size: 0.82rem;
      color: var(--text-secondary);
      opacity: 0.88;
      line-height: 1.5;
    }

    .schedule-footer {
      margin-top: auto;
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .schedule-loc {
      font-size: 0.82rem;
      color: var(--text-secondary);
      font-weight: 500;
    }

    .schedule-cal-link {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--accent-link);
      text-decoration: none;
    }

    .schedule-cal-link:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
    }

    @media (max-width: 1080px) {
      .schedules-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .schedules-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class VisitSchedulesComponent {
  readonly schedules = input.required<readonly VisitServiceSchedule[]>();
  readonly nextScheduleId = input<string | null>(null);
}
