import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ChurchMinistryAdmin } from '../models/ministries-admin.models';

@Component({
  selector: 'app-ministry-admin-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card ministry-row" [class.is-dimmed]="!ministry().isActive">
      <div class="row-main">
        <div class="row-thumb">
          <img
            class="row-thumb-img"
            [src]="ministry().imageUrl"
            [alt]="ministry().imageAlt || ministry().name"
            [style.object-position]="ministry().imagePosition || 'center center'"
            loading="lazy"
            decoding="async" />
        </div>

        <div class="row-body">
          <div class="row-kicker font-heading">
            <span class="status-text" [class.is-active]="ministry().isActive">
              {{ ministry().isActive ? 'Visible' : 'Oculto' }}
            </span>
            <span class="kicker-sep" aria-hidden="true">&middot;</span>
            <span class="kicker-schedule">{{ ministry().scheduleHint }}</span>
          </div>

          <h3 class="row-title">{{ ministry().name }}</h3>

          <p class="row-desc">{{ ministry().description }}</p>

          <div class="row-meta">
            <span>Orden #{{ ministry().displayOrder }}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{{ photoCountLabel() }}</span>
            <span aria-hidden="true">&middot;</span>
            <span>Encuadre: {{ ministry().imagePosition }}</span>
          </div>
        </div>
      </div>

      @if (canManage() || canDelete()) {
        <div class="row-actions">
          @if (canManage() && allowReorder()) {
            <div class="reorder-group" role="group" [attr.aria-label]="'Reordenar ' + ministry().name">
              <button
                type="button"
                class="btn btn-secondary btn-sm reorder-btn"
                [disabled]="busy() || isFirst()"
                [attr.aria-label]="'Subir ' + ministry().name"
                title="Subir posición"
                (click)="moveUp.emit(ministry())">
                &uarr;
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm reorder-btn"
                [disabled]="busy() || isLast()"
                [attr.aria-label]="'Bajar ' + ministry().name"
                title="Bajar posición"
                (click)="moveDown.emit(ministry())">
                &darr;
              </button>
            </div>
          }

          @if (canManage()) {
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="edit.emit(ministry())">
              Editar
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="toggleActive.emit(ministry())">
              {{ ministry().isActive ? 'Ocultar' : 'Mostrar' }}
            </button>
          }

          @if (canDelete()) {
            <button
              type="button"
              class="btn btn-sm btn-danger-subtle"
              [disabled]="busy()"
              (click)="deleteRequested.emit(ministry())">
              Eliminar
            </button>
          }
        </div>
      }
    </article>
  `,
  styles: [`
    .ministry-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-5);
      padding: var(--space-5);
      transition: opacity var(--transition-fast);
    }

    .ministry-row.is-dimmed {
      opacity: 0.72;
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

    .status-text {
      color: var(--text-secondary);
    }

    .status-text.is-active {
      color: var(--status-success-text);
    }

    .kicker-sep {
      color: var(--border-strong);
    }

    .kicker-schedule {
      color: var(--accent-gold-text);
    }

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
      font-size: 0.78rem;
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
      .ministry-row {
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
export class MinistryAdminRowComponent {
  readonly ministry = input.required<ChurchMinistryAdmin>();
  readonly canManage = input(false);
  readonly canDelete = input(false);
  readonly busy = input(false);
  readonly allowReorder = input(true);
  readonly isFirst = input(false);
  readonly isLast = input(false);

  readonly edit = output<ChurchMinistryAdmin>();
  readonly toggleActive = output<ChurchMinistryAdmin>();
  readonly moveUp = output<ChurchMinistryAdmin>();
  readonly moveDown = output<ChurchMinistryAdmin>();
  readonly deleteRequested = output<ChurchMinistryAdmin>();

  protected readonly photoCountLabel = computed(() => {
    const count = Math.max(1, this.ministry().galleryImages?.length ?? 0);
    return count === 1 ? '1 foto' : `${count} fotos`;
  });
}
