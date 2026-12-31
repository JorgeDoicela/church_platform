import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BroadcastStatus, LiveBroadcast } from '../models/broadcasting.models';

@Component({
  selector: 'app-live-control-bar',
  standalone: true,
  imports: [DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card broadcast-card">
      <div class="broadcast-main">
        @if (broadcast().thumbnailUrl) {
          <img
            class="thumb"
            [src]="broadcast().thumbnailUrl"
            [alt]="broadcast().title"
            loading="lazy"
            decoding="async" />
        } @else {
          <div class="thumb thumb-placeholder" aria-hidden="true">
            <span>{{ broadcast().seriesName || 'EN VIVO' }}</span>
          </div>
        }

        <div class="broadcast-info">
          <div class="meta-kicker font-heading">
            <span class="status-text" [attr.data-status]="broadcast().status">
              {{ statusLabel(broadcast().status) }}
            </span>

            @if (broadcast().seriesName) {
              <span class="kicker-sep" aria-hidden="true">&middot;</span>
              <span class="kicker-series">{{ broadcast().seriesName }}</span>
            }

            @if (broadcast().isFeatured) {
              <span class="kicker-sep" aria-hidden="true">&middot;</span>
              <span class="kicker-featured">Destacado</span>
            }
          </div>

          <h3 class="broadcast-title">{{ broadcast().title }}</h3>

          <p class="broadcast-meta">
            @if (broadcast().speakerName) {
              <strong>{{ broadcast().speakerName }}</strong>
            }
            @if (broadcast().scriptureReference) {
              <span>&middot; {{ broadcast().scriptureReference }}</span>
            }
            @if (broadcast().scheduledStartUtc) {
              <span>&middot; {{ broadcast().scheduledStartUtc | date: 'dd MMM yyyy, h:mm a' }}</span>
            }
          </p>

          <p class="platform-line">
            @if (broadcast().platformLinks.length > 0) {
              @for (link of broadcast().platformLinks; track link.id; let isLast = $last) {
                <span [class.platform-primary]="link.isPrimary">
                  {{ link.platform }}{{ link.isPrimary ? ' (Principal)' : '' }}
                </span>
                @if (!isLast) {
                  <span class="kicker-sep" aria-hidden="true">&middot;</span>
                }
              }
            } @else {
              <span class="empty-links">Sin enlaces de plataforma configurados</span>
            }
          </p>
        </div>
      </div>

      <div class="broadcast-actions">
        @if (canManage()) {
          @if (broadcast().status === 'Draft' || broadcast().status === 'Scheduled' || broadcast().status === 'Ended') {
            <button
              type="button"
              class="btn btn-sm"
              [class.btn-gold]="broadcast().status !== 'Ended'"
              [class.btn-secondary]="broadcast().status === 'Ended'"
              [disabled]="busy() || broadcast().platformLinks.length === 0"
              [title]="broadcast().platformLinks.length === 0 ? 'Agrega al menos un enlace de plataforma para iniciar' : 'Iniciar transmisión en vivo'"
              (click)="goLive.emit(broadcast().id)">
              {{ broadcast().status === 'Ended' ? 'Volver a En Vivo' : 'Iniciar En Vivo' }}
            </button>
          }

          @if (broadcast().status === 'Live') {
            <button
              type="button"
              class="btn btn-primary btn-sm"
              [disabled]="busy()"
              (click)="end.emit(broadcast().id)">
              Finalizar transmisión
            </button>
          }

          @if (broadcast().status === 'Ended') {
            @if (canPublishSermon()) {
              <button
                type="button"
                class="btn btn-primary btn-sm"
                [disabled]="busy()"
                (click)="publishToSermons.emit(broadcast())">
                Publicar en Sermones
              </button>
            }

            @if (broadcast().scheduledStartUtc; as scheduledUtc) {
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                [disabled]="busy()"
                (click)="reschedule.emit({ broadcastId: broadcast().id, scheduledStartUtc: scheduledUtc })">
                Volver a programada
              </button>
            }

            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="archive.emit(broadcast().id)">
              Archivar
            </button>
          }

          <button type="button" class="btn btn-secondary btn-sm" (click)="edit.emit(broadcast())">
            Editar y enlaces
          </button>
        }

        <a
          class="btn btn-secondary btn-sm"
          [routerLink]="['/envivo', broadcast().slug]"
          target="_blank"
          rel="noopener noreferrer">
          Ver visor
        </a>

        <button type="button" class="btn btn-secondary btn-sm" (click)="copyLink.emit(broadcast().slug)">
          Copiar enlace
        </button>

        @if (canDelete() && broadcast().status !== 'Live') {
          <button
            type="button"
            class="btn btn-sm btn-danger-subtle"
            [disabled]="busy()"
            (click)="delete.emit(broadcast().id)">
            Eliminar
          </button>
        }
      </div>
    </article>
  `,
  styles: [`
    .broadcast-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .broadcast-main {
      display: grid;
      grid-template-columns: 200px minmax(0, 1fr);
      gap: var(--space-5);
      align-items: center;
    }

    .thumb {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      border-radius: var(--radius-lg);
      background-color: var(--surface-elevated);
    }

    .thumb-placeholder {
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: var(--brand-navy);
      color: var(--brand-white);
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: var(--space-3);
      text-align: center;
    }

    .broadcast-info {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      min-width: 0;
    }

    .meta-kicker {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .status-text { color: var(--text-secondary); }
    .status-text[data-status='Live'] { color: var(--status-live); }
    .status-text[data-status='Scheduled'] { color: var(--status-info-text); }
    .status-text[data-status='Ended'] { color: var(--status-success-text); }

    .kicker-sep { color: var(--border-strong); }
    .kicker-series { color: var(--text-secondary); }
    .kicker-featured { color: var(--accent-gold-text); }

    .broadcast-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--text-heading);
      line-height: 1.28;
    }

    .broadcast-meta {
      margin: 0;
      font-size: 0.875rem;
      color: var(--text-secondary);
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }

    .broadcast-meta strong {
      font-weight: 600;
      color: var(--text-primary);
    }

    .platform-line {
      margin: 0;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.8rem;
      color: var(--text-secondary);
    }

    .platform-primary {
      font-weight: 600;
      color: var(--accent-primary);
    }

    .empty-links {
      font-style: italic;
    }

    .broadcast-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }

    .btn-danger-subtle {
      background: transparent;
      border-color: var(--border-strong);
      color: var(--status-danger-text);
    }

    .btn-danger-subtle:hover:not(:disabled) {
      background-color: var(--status-danger-bg);
      border-color: var(--status-danger-text);
    }

    @media (max-width: 720px) {
      .broadcast-main {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class LiveControlBarComponent {
  readonly broadcast = input.required<LiveBroadcast>();
  readonly canManage = input<boolean>(false);
  readonly canDelete = input<boolean>(false);
  readonly canPublishSermon = input<boolean>(false);
  readonly busy = input<boolean>(false);

  readonly edit = output<LiveBroadcast>();
  readonly goLive = output<string>();
  readonly reschedule = output<{ broadcastId: string; scheduledStartUtc: string }>();
  readonly publishToSermons = output<LiveBroadcast>();
  readonly end = output<string>();
  readonly archive = output<string>();
  readonly delete = output<string>();
  readonly copyLink = output<string>();

  protected statusLabel(status: BroadcastStatus): string {
    switch (status) {
      case 'Draft': return 'Borrador';
      case 'Scheduled': return 'Programada';
      case 'Live': return 'En vivo';
      case 'Ended': return 'Finalizada';
      case 'Archived': return 'Archivada';
    }
  }
}
