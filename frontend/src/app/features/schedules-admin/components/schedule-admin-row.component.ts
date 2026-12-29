import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  formatTimeRange,
  getDayLabel,
  getModalityLabel
} from '../../../shared/schedules/public-schedule.utils';
import { ServiceScheduleAdmin } from '../models/schedules-admin.models';

@Component({
  selector: 'app-schedule-admin-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card schedule-row" [class.is-inactive]="!schedule().isActive">
      <div class="row-main">
        <div class="row-time-block">
          <span class="row-day font-heading">{{ dayLabel() }}</span>
          <span class="row-time font-heading">{{ timeRange() }}</span>
          <span class="row-modality">{{ modalityLabel() }}</span>
        </div>

        <div class="row-body">
          <div class="row-kicker font-heading">
            <span class="status-text" [class.is-active]="schedule().isActive">
              {{ schedule().isActive ? 'Activo' : 'Oculto' }}
            </span>
            @if (schedule().showInHeroSummary) {
              <span class="kicker-sep" aria-hidden="true">&middot;</span>
              <span class="kicker-featured">Destacado en portada</span>
            }
            @if (schedule().isLiveStreamed) {
              <span class="kicker-sep" aria-hidden="true">&middot;</span>
              <span class="kicker-live">Transmisión en vivo</span>
            }
          </div>

          <h3 class="row-title">{{ schedule().title }}</h3>

          @if (schedule().description) {
            <p class="row-desc">{{ schedule().description }}</p>
          }

          <div class="row-meta">
            <span>{{ schedule().location }}</span>
            <span>&middot;</span>
            <span>{{ schedule().durationMinutes }} min</span>
            @if (schedule().audienceNote) {
              <span>&middot;</span>
              <span>{{ schedule().audienceNote }}</span>
            }
            @if (schedule().meetingUrl) {
              <span>&middot;</span>
              <a
                class="meta-link"
                [href]="schedule().meetingUrl"
                target="_blank"
                rel="noopener noreferrer">
                Enlace configurado
              </a>
            }
          </div>
        </div>
      </div>

      @if (canManage() || canDelete()) {
        <div class="row-actions">
          @if (canManage() && allowReorder()) {
            <div class="reorder-group" role="group" [attr.aria-label]="'Reordenar ' + schedule().title">
              <button
                type="button"
                class="btn btn-secondary btn-sm reorder-btn"
                [disabled]="busy() || isFirst()"
                [attr.aria-label]="'Subir ' + schedule().title"
                title="Subir posición"
                (click)="moveUp.emit(schedule())">
                &uarr;
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm reorder-btn"
                [disabled]="busy() || isLast()"
                [attr.aria-label]="'Bajar ' + schedule().title"
                title="Bajar posición"
                (click)="moveDown.emit(schedule())">
                &darr;
              </button>
            </div>
          }

          @if (canManage()) {
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="edit.emit(schedule())">
              Editar
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="toggleActive.emit(schedule())">
              {{ schedule().isActive ? 'Ocultar' : 'Activar' }}
            </button>
          }

          @if (canDelete()) {
            <button
              type="button"
              class="btn btn-sm btn-danger-subtle"
              [disabled]="busy()"
              (click)="deleteRequested.emit(schedule())">
              Eliminar
            </button>
          }
        </div>
      }
    </article>
  `,
  styles: [`
    .schedule-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-5);
      padding: var(--space-5);
      transition: opacity var(--transition-fast);
    }

    .schedule-row.is-inactive {
      opacity: 0.7;
    }

    .row-main {
      display: flex;
      align-items: flex-start;
      gap: var(--space-5);
      min-width: 0;
      flex: 1;
    }

    .row-time-block {
      min-width: 175px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-right: var(--space-4);
      border-right: 1px solid var(--border-subtle);
    }

    .row-day {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .row-time {
      font-size: 1.05rem;
      font-weight: 700;
      color: var(--text-heading);
      line-height: 1.25;
    }

    .row-modality {
      font-size: 0.78rem;
      color: var(--text-secondary);
      font-weight: 500;
    }

    .row-body {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      min-width: 0;
      flex: 1;
    }

    .row-kicker {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.07em;
      text-transform: uppercase;
    }

    .status-text { color: var(--text-secondary); }
    .status-text.is-active { color: var(--status-success-text); }
    .kicker-sep { color: var(--border-strong); }
    .kicker-featured { color: var(--accent-gold-text); }
    .kicker-live { color: var(--status-live); }

    .row-title {
      font-family: var(--font-heading);
      font-size: 1.05rem;
      font-weight: 700;
      color: var(--text-heading);
      margin: 0;
    }

    .row-desc {
      font-size: 0.875rem;
      color: var(--text-secondary);
      line-height: 1.55;
      margin: 0;
    }

    .row-meta {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      flex-wrap: wrap;
      font-size: 0.8rem;
      color: var(--text-secondary);
    }

    .meta-link {
      color: var(--accent-link);
      font-weight: 600;
      text-decoration: none;
    }

    .meta-link:hover {
      text-decoration: underline;
    }

    .row-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      flex-shrink: 0;
    }

    .reorder-group {
      display: inline-flex;
      gap: 4px;
    }

    .reorder-btn {
      min-width: 34px;
      padding-inline: 0.55rem;
    }

    @media (max-width: 960px) {
      .schedule-row {
        flex-direction: column;
        align-items: stretch;
      }

      .row-main {
        flex-direction: column;
        gap: var(--space-3);
      }

      .row-time-block {
        border-right: 0;
        border-bottom: 1px solid var(--border-subtle);
        padding-right: 0;
        padding-bottom: var(--space-3);
        min-width: 0;
      }
    }
  `]
})
export class ScheduleAdminRowComponent {
  readonly schedule = input.required<ServiceScheduleAdmin>();
  readonly canManage = input(false);
  readonly canDelete = input(false);
  readonly busy = input(false);
  readonly allowReorder = input(true);
  readonly isFirst = input(false);
  readonly isLast = input(false);

  readonly edit = output<ServiceScheduleAdmin>();
  readonly toggleActive = output<ServiceScheduleAdmin>();
  readonly moveUp = output<ServiceScheduleAdmin>();
  readonly moveDown = output<ServiceScheduleAdmin>();
  readonly deleteRequested = output<ServiceScheduleAdmin>();

  protected readonly dayLabel = computed(() => getDayLabel(this.schedule().dayOfWeek, true));
  protected readonly timeRange = computed(() =>
    formatTimeRange(this.schedule().startTime, this.schedule().endTime)
  );
  protected readonly modalityLabel = computed(() => getModalityLabel(this.schedule().modality));
}
