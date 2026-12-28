import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SermonAdmin } from '../models/sermons-admin.models';

@Component({
  selector: 'app-sermon-admin-row',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card sermon-row">
      <div class="row-main">
        <div class="row-media">
          @if (sermon().thumbnailUrl; as thumb) {
            <img class="row-thumb" [src]="thumb" [alt]="sermon().title" loading="lazy" decoding="async" />
          } @else {
            <div class="row-thumb-placeholder font-heading">IBSS</div>
          }
        </div>

        <div class="row-content">
          <div class="row-kicker font-heading">
            <span class="status-text" [attr.data-status]="sermon().status">{{ statusLabel() }}</span>
            @if (sermon().isFeatured) {
              <span class="kicker-sep" aria-hidden="true">&middot;</span>
              <span class="kicker-featured">Destacado en portada</span>
            }
            @if (sermon().seriesTitle) {
              <span class="kicker-sep" aria-hidden="true">&middot;</span>
              <span class="kicker-muted">{{ sermon().seriesTitle }}</span>
            }
            @if (sermon().videoPlatform !== 'None') {
              <span class="kicker-sep" aria-hidden="true">&middot;</span>
              <span class="kicker-muted">{{ sermon().videoPlatform }}</span>
            }
          </div>

          <h3 class="row-title">{{ sermon().title }}</h3>

          <p class="row-meta">
            <strong>{{ sermon().speakerName }}</strong>
            <span>&middot;</span>
            <span>{{ formattedDate() }}</span>
            @if (sermon().scriptureReference) {
              <span>&middot;</span>
              <span>{{ sermon().scriptureReference }}</span>
            }
            <span>&middot;</span>
            <span>{{ sermon().viewCount }} {{ sermon().viewCount === 1 ? 'vista' : 'vistas' }}</span>
          </p>
        </div>
      </div>

      <div class="row-actions">
        @if (sermon().status === 'Published') {
          <a
            class="btn btn-secondary btn-sm"
            [routerLink]="['/sermones', sermon().slug]"
            target="_blank"
            rel="noopener noreferrer">
            Ver
          </a>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="busy()"
            (click)="copyLink.emit(sermon())">
            Copiar enlace
          </button>
        }

        @if (canManage()) {
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="busy()"
            (click)="edit.emit(sermon())">
            Editar
          </button>

          @if (sermon().status !== 'Published') {
            <button
              type="button"
              class="btn btn-primary btn-sm"
              [disabled]="busy()"
              (click)="publish.emit(sermon().id)">
              Publicar
            </button>
          } @else {
            <button
              type="button"
              class="btn btn-sm"
              [class.btn-gold]="!sermon().isFeatured"
              [class.btn-secondary]="sermon().isFeatured"
              [disabled]="busy()"
              (click)="toggleFeatured.emit(sermon())">
              {{ sermon().isFeatured ? 'Quitar destacado' : 'Destacar' }}
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="unpublish.emit(sermon().id)">
              Borrador
            </button>
          }

          @if (sermon().status !== 'Archived') {
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="archive.emit(sermon().id)">
              Archivar
            </button>
          }
        }

        @if (canDelete()) {
          <button
            type="button"
            class="btn btn-sm btn-danger-subtle"
            [disabled]="busy()"
            (click)="delete.emit(sermon())">
            Eliminar
          </button>
        }
      </div>
    </article>
  `,
  styles: [`
    .sermon-row {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .row-main {
      display: grid;
      grid-template-columns: 192px minmax(0, 1fr);
      gap: var(--space-5);
      align-items: center;
    }

    .row-media {
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-lg);
      overflow: hidden;
      background-color: var(--surface-sidebar);
    }

    .row-thumb {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .row-thumb-placeholder {
      width: 100%;
      height: 100%;
      display: grid;
      place-items: center;
      color: var(--brand-sky);
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }

    .row-content {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      min-width: 0;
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

    .status-text { color: var(--status-info-text); }
    .status-text[data-status='Published'] { color: var(--status-success-text); }
    .status-text[data-status='Archived'] { color: var(--text-secondary); }
    .kicker-sep { color: var(--border-strong); }
    .kicker-featured { color: var(--accent-gold-text); }
    .kicker-muted { color: var(--text-secondary); }

    .row-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.12rem;
      font-weight: 700;
      color: var(--text-heading);
      line-height: 1.3;
    }

    .row-meta {
      margin: 0;
      display: flex;
      align-items: center;
      gap: 0.45rem;
      flex-wrap: wrap;
      font-size: 0.85rem;
      color: var(--text-secondary);
    }

    .row-meta strong {
      font-weight: 600;
      color: var(--text-primary);
    }

    .row-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }

    @media (max-width: 720px) {
      .row-main {
        grid-template-columns: 1fr;
      }

      .row-media {
        max-width: 260px;
      }
    }
  `]
})
export class SermonAdminRowComponent {
  readonly sermon = input.required<SermonAdmin>();
  readonly canManage = input(false);
  readonly canDelete = input(false);
  readonly busy = input(false);

  readonly edit = output<SermonAdmin>();
  readonly publish = output<string>();
  readonly unpublish = output<string>();
  readonly archive = output<string>();
  readonly toggleFeatured = output<SermonAdmin>();
  readonly delete = output<SermonAdmin>();
  readonly copyLink = output<SermonAdmin>();

  protected readonly statusLabel = computed(() => {
    switch (this.sermon().status) {
      case 'Published': return 'Publicado';
      case 'Archived': return 'Archivado';
      default: return 'Borrador';
    }
  });

  protected readonly formattedDate = computed(() => {
    const raw = this.sermon().preachedOn;
    const parts = raw.split('-').map((n) => Number(n));
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
      return raw;
    }
    return new Intl.DateTimeFormat('es-EC', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(new Date(parts[0], parts[1] - 1, parts[2]));
  });
}
