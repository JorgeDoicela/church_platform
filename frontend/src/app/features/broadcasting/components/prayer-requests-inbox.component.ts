import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { BroadcastPrayerRequest, PrayerRequestStatus } from '../models/broadcasting.models';

@Component({
  selector: 'app-prayer-requests-inbox',
  standalone: true,
  imports: [DatePipe, LoaderComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack">
      @if (loading()) {
        <app-loader mode="block" size="md" label="Cargando peticiones de oración..." />
      } @else if (prayers().length === 0) {
        <app-empty-state
          title="Sin peticiones de oración registradas"
          description="Las peticiones enviadas por la congregación desde /envivo aparecerán en esta bandeja pastoral." />
      } @else {
        @for (prayer of prayers(); track prayer.id) {
          <article class="card prayer-card">
            <div class="prayer-head">
              <div class="prayer-meta">
                <span class="prayer-status font-heading" [attr.data-status]="prayer.status">
                  {{ statusLabel(prayer.status) }}
                </span>
                <span class="meta-sep" aria-hidden="true">&middot;</span>
                <strong class="prayer-author">{{ prayer.isAnonymous ? 'Anónimo' : (prayer.requesterName || 'Sin nombre') }}</strong>
                <span class="meta-sep" aria-hidden="true">&middot;</span>
                <span class="meta-text">{{ prayer.broadcastTitle }}</span>
                <span class="meta-sep" aria-hidden="true">&middot;</span>
                <span class="meta-text">{{ prayer.createdAtUtc | date: 'dd MMM yyyy, h:mm a' }}</span>
              </div>
              @if (prayer.contactInfo) {
                <span class="contact-info">Contacto: {{ prayer.contactInfo }}</span>
              }
            </div>

            <p class="prayer-body">{{ prayer.requestText }}</p>

            @if (canManage()) {
              <div class="prayer-actions">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  [disabled]="busy() || prayer.status === 'Reviewed'"
                  (click)="statusChanged.emit({ id: prayer.id, status: 'Reviewed' })">
                  Marcar revisada
                </button>
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  [disabled]="busy() || prayer.status === 'Prayed'"
                  (click)="statusChanged.emit({ id: prayer.id, status: 'Prayed' })">
                  Marcar orada
                </button>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  [disabled]="busy() || prayer.status === 'Archived'"
                  (click)="statusChanged.emit({ id: prayer.id, status: 'Archived' })">
                  Archivar
                </button>
              </div>
            }
          </article>
        }
      }
    </div>
  `,
  styles: [`
    .prayer-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .prayer-head,
    .prayer-meta,
    .prayer-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      align-items: center;
    }

    .prayer-head {
      justify-content: space-between;
    }

    .prayer-status {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    .prayer-status[data-status='Pending'] { color: var(--accent-gold-text); }
    .prayer-status[data-status='Reviewed'] { color: var(--status-info-text); }
    .prayer-status[data-status='Prayed'] { color: var(--status-success-text); }

    .meta-sep { color: var(--border-strong); }
    .prayer-author { font-size: 0.92rem; color: var(--text-heading); }
    .meta-text { font-size: 0.84rem; color: var(--text-secondary); }
    .contact-info { font-size: 0.82rem; font-weight: 600; color: var(--accent-primary); }

    .prayer-body {
      margin: 0;
      color: var(--text-primary);
      line-height: 1.65;
      white-space: pre-line;
    }

    .prayer-actions {
      padding-top: var(--space-3);
      border-top: 1px solid var(--border-subtle);
      gap: var(--space-2);
    }
  `]
})
export class PrayerRequestsInboxComponent {
  readonly prayers = input.required<readonly BroadcastPrayerRequest[]>();
  readonly loading = input<boolean>(false);
  readonly busy = input<boolean>(false);
  readonly canManage = input<boolean>(false);

  readonly statusChanged = output<{ id: string; status: PrayerRequestStatus }>();

  protected statusLabel(status: PrayerRequestStatus): string {
    switch (status) {
      case 'Pending': return 'Pendiente';
      case 'Reviewed': return 'Revisada';
      case 'Prayed': return 'Orada';
      case 'Archived': return 'Archivada';
    }
  }
}
