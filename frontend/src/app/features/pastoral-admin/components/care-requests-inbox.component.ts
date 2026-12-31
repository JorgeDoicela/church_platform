import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  CONTACT_METHOD_LABELS,
  CareRequestAdmin,
  CareRequestStatus,
  REQUEST_STATUS_LABELS,
  REQUEST_TYPE_LABELS,
  UpdateCareRequestTrackingPayload
} from '../models/pastoral-admin.models';

@Component({
  selector: 'app-care-requests-inbox',
  standalone: true,
  imports: [DatePipe, FormsModule, EmptyStateComponent, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="inbox-layout">
      <div class="card inbox-list">
        @if (requests().length === 0) {
          <app-empty-state
            title="Sin solicitudes en este filtro"
            description="No hay solicitudes pastorales que coincidan con el filtro seleccionado." />
        } @else {
          @for (req of requests(); track req.id) {
            <button
              type="button"
              class="request-row"
              [class.is-selected]="selected()?.id === req.id"
              (click)="selectRequest(req)">
              <div class="request-row-top">
                <strong class="font-heading">
                  {{ req.isAnonymous ? 'Solicitud anónima' : (req.requesterName || 'Sin nombre') }}
                </strong>
                <span class="badge-pill" [class.is-high]="req.urgencyLevel === 'High'">
                  {{ req.urgencyLevel === 'High' ? 'Prioritaria' : statusLabel(req.status) }}
                </span>
              </div>
              <p class="request-row-meta">
                {{ typeLabel(req.requestType) }} · {{ req.createdAtUtc | date:'dd/MM/yyyy HH:mm' }}
              </p>
              <p class="request-row-preview">{{ req.message }}</p>
            </button>
          }
        }
      </div>

      <div class="card inbox-detail">
        @if (selected(); as current) {
          <div class="stack">
            <div class="detail-header">
              <div>
                <p class="eyebrow">{{ typeLabel(current.requestType) }}</p>
                <h3 class="font-heading">
                  {{ current.isAnonymous ? 'Solicitud anónima' : (current.requesterName || 'Visitante') }}
                </h3>
                <p class="text-muted">
                  Recibida el {{ current.createdAtUtc | date:'dd/MM/yyyy HH:mm' }}
                  @if (current.topicSlug) {
                    · Tema: {{ current.topicSlug }}
                  }
                </p>
              </div>
              <span class="badge-pill" [class.is-high]="current.urgencyLevel === 'High'">
                {{ statusLabel(current.status) }}
              </span>
            </div>

            <div class="detail-section">
              <p class="eyebrow">Contacto preferido</p>
              <p class="detail-value">
                {{ contactMethodLabel(current.preferredContactMethod) }}
                @if (current.contactValue) {
                  — <strong>{{ current.contactValue }}</strong>
                }
              </p>
            </div>

            <div class="detail-section">
              <p class="eyebrow">Mensaje confidencial</p>
              <p class="detail-message">{{ current.message }}</p>
            </div>

            @if (canManage()) {
              <form class="form-stack tracking-form" (ngSubmit)="onSaveTracking(current)">
                <div class="field">
                  <label for="req-status">Estado de seguimiento pastoral</label>
                  <select
                    id="req-status"
                    name="status"
                    class="input"
                    [ngModel]="editStatus()"
                    (ngModelChange)="editStatus.set($event)">
                    <option value="Pending">Pendiente</option>
                    <option value="InReview">En revisión</option>
                    <option value="Contacted">Contactado</option>
                    <option value="Prayed">Orado</option>
                    <option value="Closed">Cerrado</option>
                  </select>
                </div>

                <div class="field">
                  <label for="req-notes">Notas internas privadas (solo equipo pastoral)</label>
                  <textarea
                    id="req-notes"
                    name="internalNotes"
                    class="input"
                    rows="4"
                    maxlength="4000"
                    placeholder="Registra seguimiento, llamadas o acuerdos de oración..."
                    [ngModel]="editNotes()"
                    (ngModelChange)="editNotes.set($event)"></textarea>
                </div>

                <div class="detail-actions">
                  <button type="submit" class="btn btn-primary btn-sm" [disabled]="saving()">
                    @if (saving()) {
                      <app-loader size="xs" tone="inherit" />
                      <span>Guardando...</span>
                    } @else {
                      <span>Guardar seguimiento</span>
                    }
                  </button>

                  @if (canDelete()) {
                    <button
                      type="button"
                      class="btn btn-secondary btn-sm"
                      [disabled]="saving()"
                      (click)="deleted.emit(current.id)">
                      Eliminar solicitud
                    </button>
                  }
                </div>
              </form>
            }
          </div>
        } @else {
          <app-empty-state
            title="Selecciona una solicitud"
            description="Elige un elemento de la lista para leer el mensaje completo y registrar el seguimiento pastoral." />
        }
      </div>
    </div>
  `,
  styles: [`
    .inbox-layout {
      display: grid;
      grid-template-columns: minmax(280px, 0.9fr) minmax(0, 1.3fr);
      gap: var(--space-5);
      align-items: start;
    }

    .inbox-list {
      padding: var(--space-2);
      display: flex;
      flex-direction: column;
    }

    .request-row {
      width: 100%;
      text-align: left;
      background: transparent;
      border: 0;
      border-bottom: 1px solid var(--border-subtle);
      padding: var(--space-4);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      border-radius: var(--radius-md);
      transition: background-color var(--transition-fast);
    }

    .request-row:hover {
      background-color: var(--surface-elevated);
    }

    .request-row.is-selected {
      background-color: var(--accent-soft);
    }

    .request-row-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-2);
      color: var(--text-primary);
    }

    .request-row-meta {
      margin: 0;
      font-size: 0.78rem;
      color: var(--text-secondary);
    }

    .request-row-preview {
      margin: 0;
      font-size: 0.86rem;
      color: var(--text-secondary);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .inbox-detail {
      padding: var(--space-6);
    }

    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-4);
      padding-bottom: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
    }

    .detail-header h3 {
      margin: var(--space-1) 0;
    }

    .detail-section {
      padding-bottom: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
    }

    .detail-value,
    .detail-message {
      margin: var(--space-2) 0 0;
      color: var(--text-primary);
      line-height: 1.7;
      white-space: pre-wrap;
    }

    .badge-pill {
      display: inline-flex;
      align-items: center;
      padding: 0.2rem 0.65rem;
      border-radius: var(--radius-pill);
      font-size: 0.75rem;
      font-weight: 700;
      background-color: var(--surface-elevated);
      color: var(--text-primary);
    }

    .badge-pill.is-high {
      background-color: var(--accent-gold);
      color: var(--brand-navy);
    }

    .detail-actions {
      display: flex;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    @media (max-width: 960px) {
      .inbox-layout {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CareRequestsInboxComponent {
  readonly requests = input<readonly CareRequestAdmin[]>([]);
  readonly canManage = input<boolean>(false);
  readonly canDelete = input<boolean>(false);
  readonly saving = input<boolean>(false);

  readonly trackingSaved = output<{ readonly requestId: string; readonly payload: UpdateCareRequestTrackingPayload }>();
  readonly deleted = output<string>();

  protected readonly selected = signal<CareRequestAdmin | null>(null);
  protected readonly editStatus = signal<CareRequestStatus>('Pending');
  protected readonly editNotes = signal('');

  protected selectRequest(req: CareRequestAdmin): void {
    this.selected.set(req);
    this.editStatus.set(req.status);
    this.editNotes.set(req.internalNotes ?? '');
  }

  protected onSaveTracking(req: CareRequestAdmin): void {
    this.trackingSaved.emit({
      requestId: req.id,
      payload: {
        status: this.editStatus(),
        assignedUserId: req.assignedUserId,
        internalNotes: this.editNotes().trim() || null
      }
    });
  }

  protected typeLabel(type: CareRequestAdmin['requestType']): string {
    return REQUEST_TYPE_LABELS[type] ?? type;
  }

  protected statusLabel(status: CareRequestStatus): string {
    return REQUEST_STATUS_LABELS[status] ?? status;
  }

  protected contactMethodLabel(method: CareRequestAdmin['preferredContactMethod']): string {
    return CONTACT_METHOD_LABELS[method] ?? method;
  }
}
