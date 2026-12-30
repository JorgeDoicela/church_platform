import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { VisitServiceSchedule } from '../models/visit.models';

@Component({
  selector: 'app-visit-schedules',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="schedules-list" role="list" aria-label="Horarios de reunión semanales">
      @for (item of schedules(); track item.id) {
        <article class="schedule-row" role="listitem" [class.is-next]="nextScheduleId() === item.id">
          <div class="schedule-when">
            <div class="schedule-meta">
              <span class="schedule-day font-heading">
                {{ item.dayLabel }} &middot; {{ item.modalityLabel }}
              </span>
              @if (nextScheduleId() === item.id) {
                <span class="schedule-next font-heading">Próxima</span>
              }
            </div>
            <div class="schedule-time font-heading">{{ item.timeLabel }}</div>
          </div>

          <div class="schedule-main">
            <h3 class="schedule-title">{{ item.title }}</h3>
            @if (item.description) {
              <p class="schedule-desc">{{ item.description }}</p>
            }
            @if (item.audienceNote) {
              <p class="schedule-note">{{ item.audienceNote }}</p>
            }
          </div>

          <div class="schedule-where">
            <span class="schedule-loc">{{ item.location }}</span>
            @if (item.meetingUrl) {
              <a
                class="schedule-cal-link font-heading"
                [href]="item.meetingUrl"
                target="_blank"
                rel="noopener noreferrer">
                <span>Unirse en línea</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </a>
            }
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .schedules-list {
      width: 100%;
      max-width: 1180px;
      margin-inline: auto;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
    }

    .schedule-row {
      display: grid;
      grid-template-columns: minmax(210px, 0.72fr) minmax(0, 1.45fr) minmax(170px, 0.65fr);
      gap: clamp(1rem, 3vw, 2.5rem);
      align-items: baseline;
      padding: clamp(1.35rem, 2.5vw, 1.85rem) 0;
      border-bottom: 1px solid var(--border-subtle);
    }

    .schedule-when {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .schedule-meta {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .schedule-day {
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: var(--tracking-eyebrow);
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
      font-size: clamp(1.22rem, 1.75vw, 1.52rem);
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--text-heading);
      line-height: 1.2;
    }

    .schedule-main {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      min-width: 0;
    }

    .schedule-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.04rem, 1.3vw, 1.16rem);
      font-weight: 700;
      color: var(--text-heading);
      line-height: 1.3;
    }

    .schedule-desc {
      margin: 0;
      font-size: 0.94rem;
      color: var(--text-secondary);
      line-height: 1.65;
      max-width: 56ch;
    }

    .schedule-note {
      margin: 0.1rem 0 0;
      font-size: 0.82rem;
      color: var(--text-secondary);
      opacity: 0.85;
      line-height: 1.5;
    }

    .schedule-where {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      text-align: right;
      gap: 0.4rem;
    }

    .schedule-loc {
      font-size: 0.86rem;
      color: var(--text-secondary);
      font-weight: 500;
      line-height: 1.45;
    }

    .schedule-cal-link {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--accent-link);
      text-decoration: none;
    }

    .schedule-cal-link svg {
      width: 14px;
      height: 14px;
      transition: transform var(--transition-fast);
    }

    .schedule-cal-link:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .schedule-cal-link:hover svg {
      transform: translateX(2px);
    }

    @media (max-width: 860px) {
      .schedule-row {
        grid-template-columns: 1fr;
        gap: var(--space-3);
        padding: var(--space-5) 0;
      }

      .schedule-where {
        align-items: flex-start;
        text-align: left;
      }
    }
  `]
})
export class VisitSchedulesComponent {
  readonly schedules = input.required<readonly VisitServiceSchedule[]>();
  readonly nextScheduleId = input<string | null>(null);
}
