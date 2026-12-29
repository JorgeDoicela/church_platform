import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  formatEventDateLabel,
  formatEventTimeRange
} from '../../../shared/events/public-event.utils';
import { ChurchEventAdmin } from '../models/events-admin.models';

@Component({
  selector: 'app-event-admin-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card event-row" [class.is-dimmed]="event().status !== 'Published'">
      <div class="row-main">
        <div class="row-thumb">
          <img
            class="row-thumb-img"
            [src]="event().imageUrl"
            [alt]="event().imageAlt || event().title"
            [style.object-position]="event().imagePosition || 'center 35%'"
            loading="lazy"
            decoding="async" />
        </div>

        <div class="row-body">
          <div class="row-kicker font-heading">
            <span
              class="status-text"
              [class.is-published]="event().status === 'Published'"
              [class.is-cancelled]="event().status === 'Cancelled'">
              {{ statusLabel() }}
            </span>
            @if (isPast()) {
              <span class="kicker-sep" aria-hidden="true">&middot;</span>
              <span class="kicker-past">Finalizada</span>
            }
            @if (event().isFeatured) {
              <span class="kicker-sep" aria-hidden="true">&middot;</span>
              <span class="kicker-featured">Destacada</span>
            }
            <span class="kicker-sep" aria-hidden="true">&middot;</span>
            <span class="kicker-date">{{ dateLabel() }}</span>
          </div>

          <h3 class="row-title">{{ event().title }}</h3>

          <p class="row-desc">{{ event().description }}</p>

          <div class="row-meta">
            <span>{{ timeRange() }}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{{ event().location }}</span>
          </div>
        </div>
      </div>

      @if (canManage() || canDelete()) {
        <div class="row-actions">
          @if (canManage() && allowReorder()) {
            <div class="reorder-group" role="group" [attr.aria-label]="'Reordenar ' + event().title">
              <button
                type="button"
                class="btn btn-secondary btn-sm reorder-btn"
                [disabled]="busy() || isFirst()"
                [attr.aria-label]="'Subir ' + event().title"
                title="Subir posición"
                (click)="moveUp.emit(event())">
                &uarr;
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm reorder-btn"
                [disabled]="busy() || isLast()"
                [attr.aria-label]="'Bajar ' + event().title"
                title="Bajar posición"
                (click)="moveDown.emit(event())">
                &darr;
              </button>
            </div>
          }

          @if (canManage()) {
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="edit.emit(event())">
              Editar
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="togglePublished.emit(event())">
              {{ event().status === 'Published' ? 'Ocultar' : 'Publicar' }}
            </button>
            @if (event().status !== 'Cancelled') {
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                [disabled]="busy()"
                (click)="cancelRequested.emit(event())">
                Cancelar
              </button>
            }
          }

          @if (canDelete()) {
            <button
              type="button"
              class="btn btn-sm btn-danger-subtle"
              [disabled]="busy()"
              (click)="deleteRequested.emit(event())">
              Eliminar
            </button>
          }
        </div>
      }
    </article>
  `,
  styles: [`
    .event-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-5);
      padding: var(--space-5);
      transition: opacity var(--transition-fast);
    }

    .event-row.is-dimmed {
      opacity: 0.76;
    }

    .row-main {
      display: flex;
      align-items: flex-start;
      gap: var(--space-5);
      min-width: 0;
      flex: 1;
    }

    .row-thumb {
      position: relative;
      width: 168px;
      aspect-ratio: 16 / 10;
      border-radius: var(--radius-md);
      overflow: hidden;
      flex-shrink: 0;
      background-color: var(--surface-sidebar);
      border: 1px solid var(--border-subtle);
    }

    .row-thumb-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .row-body {
      display: flex;
      flex-direction: column;
      gap: 0.32rem;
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
    .status-text.is-published { color: var(--status-success-text); }
    .status-text.is-cancelled { color: var(--status-danger-text, #b42318); }
    .kicker-sep { color: var(--border-strong); }
    .kicker-featured { color: var(--accent-gold-text); }
    .kicker-past { color: var(--text-secondary); }
    .kicker-date { color: var(--accent-gold-text); }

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
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .row-meta {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      flex-wrap: wrap;
      font-size: 0.8rem;
      color: var(--text-secondary);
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
      .event-row {
        flex-direction: column;
        align-items: stretch;
      }

      .row-main {
        flex-direction: column;
        gap: var(--space-3);
      }

      .row-thumb {
        width: 100%;
        max-width: 320px;
      }
    }
  `]
})
export class EventAdminRowComponent {
  readonly event = input.required<ChurchEventAdmin>();
  readonly canManage = input(false);
  readonly canDelete = input(false);
  readonly busy = input(false);
  readonly allowReorder = input(true);
  readonly isFirst = input(false);
  readonly isLast = input(false);

  readonly edit = output<ChurchEventAdmin>();
  readonly togglePublished = output<ChurchEventAdmin>();
  readonly cancelRequested = output<ChurchEventAdmin>();
  readonly moveUp = output<ChurchEventAdmin>();
  readonly moveDown = output<ChurchEventAdmin>();
  readonly deleteRequested = output<ChurchEventAdmin>();

  protected readonly dateLabel = computed(() => formatEventDateLabel(this.event().eventDate));
  protected readonly timeRange = computed(() =>
    formatEventTimeRange(this.event().startTime, this.event().endTime)
  );
  protected readonly statusLabel = computed(() => {
    switch (this.event().status) {
      case 'Published':
        return 'Publicado';
      case 'Cancelled':
        return 'Cancelado';
      default:
        return 'Borrador';
    }
  });
  protected readonly isPast = computed(() => {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return this.event().eventDate < todayIso;
  });
}
