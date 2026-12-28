import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { SermonSeriesAdmin } from '../models/sermons-admin.models';

@Component({
  selector: 'app-sermon-series-grid',
  standalone: true,
  imports: [EmptyStateComponent, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stack" aria-live="polite">
      @if (loading()) {
        <app-loader mode="block" size="md" label="Cargando series..." />
      } @else if (series().length === 0) {
        <app-empty-state
          title="Aún no hay series creadas"
          description="Agrupa tus sermones en series expositivas (por ejemplo: Carta a los Hebreos, 1 Juan) para facilitar la navegación.">
          @if (canManage()) {
            <button type="button" class="btn btn-primary btn-sm" (click)="createRequested.emit()">
              Crear primera serie
            </button>
          }
        </app-empty-state>
      } @else {
        <div class="grid-3">
          @for (s of series(); track s.id) {
            <article class="card series-card">
              <div class="series-card-top">
                <span class="series-status font-heading" [attr.data-status]="s.status">
                  {{ s.status === 'Active' ? 'Activa' : s.status === 'Completed' ? 'Finalizada' : 'Archivada' }}
                </span>
                <span class="series-counts mono">
                  {{ s.publishedSermons }}/{{ s.totalSermons }} publicados
                </span>
              </div>

              <h3 class="series-title">{{ s.title }}</h3>
              @if (s.scriptureRange) {
                <span class="public-eyebrow">{{ s.scriptureRange }}</span>
              }
              @if (s.description) {
                <p class="series-desc">{{ s.description }}</p>
              }

              <div class="series-actions">
                @if (canManage()) {
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="busy()"
                    (click)="editRequested.emit(s)">
                    Editar
                  </button>
                }
                @if (canDelete()) {
                  <button
                    type="button"
                    class="btn btn-sm btn-danger-subtle"
                    [disabled]="busy()"
                    (click)="deleteRequested.emit(s)">
                    Eliminar
                  </button>
                }
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: [`
    .series-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .series-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
    }

    .series-status {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    .series-status[data-status='Active'] { color: var(--status-success-text); }
    .series-status[data-status='Completed'] { color: var(--accent-gold-text); }

    .series-counts {
      font-size: 0.76rem;
      color: var(--text-secondary);
    }

    .series-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--text-heading);
    }

    .series-desc {
      margin: 0;
      font-size: 0.88rem;
      line-height: 1.6;
      color: var(--text-secondary);
      flex: 1;
    }

    .series-actions {
      display: flex;
      gap: var(--space-2);
      margin-top: var(--space-2);
      padding-top: var(--space-3);
      border-top: 1px solid var(--border-subtle);
    }
  `]
})
export class SermonSeriesGridComponent {
  readonly series = input.required<readonly SermonSeriesAdmin[]>();
  readonly loading = input(false);
  readonly busy = input(false);
  readonly canManage = input(false);
  readonly canDelete = input(false);

  readonly createRequested = output<void>();
  readonly editRequested = output<SermonSeriesAdmin>();
  readonly deleteRequested = output<SermonSeriesAdmin>();
}
