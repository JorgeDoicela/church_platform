import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { LiveChannelAdmin, LivePlatform } from '../models/broadcasting.models';
import { BroadcastingApiService } from '../services/broadcasting-api.service';

interface EditableChannelRow {
  readonly platform: LivePlatform;
  readonly displayOrder: number;
  readonly placeholder: string;
  label: string;
  channelUrl: string;
  isActive: boolean;
  saving: boolean;
  saved: boolean;
}

const DEFAULT_CHANNEL_SLOTS: readonly {
  readonly platform: LivePlatform;
  readonly label: string;
  readonly displayOrder: number;
  readonly placeholder: string;
}[] = [
  { platform: 'YouTube', label: 'YouTube', displayOrder: 1, placeholder: 'https://www.youtube.com/@ibss-ecuador/live' },
  { platform: 'Facebook', label: 'Facebook', displayOrder: 2, placeholder: 'https://www.facebook.com/IBSoberanoSenor/live' },
  { platform: 'TikTok', label: 'TikTok', displayOrder: 3, placeholder: 'https://www.tiktok.com/@ibss_ecuador' }
];

@Component({
  selector: 'app-live-channels-panel',
  standalone: true,
  imports: [FormsModule, LoaderComponent, ErrorBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="channels-panel stack" aria-labelledby="channels-panel-title">
      <div class="panel-intro">
        <span class="eyebrow">ACCESOS PERMANENTES EN /ENVIVO</span>
        <h2 id="channels-panel-title" class="panel-title">Canales oficiales de transmisión</h2>
        <p class="panel-desc">
          Estos enlaces aparecen siempre en la página pública /envivo para que la congregación pueda entrar directo a YouTube, Facebook o TikTok antes o durante cada culto sin configurar nada cada semana.
        </p>
      </div>

      <app-error-banner [message]="error()" />

      @if (loading()) {
        <app-loader mode="block" size="md" label="Cargando canales oficiales..." />
      } @else {
        <div class="channels-list">
          @for (row of rows(); track row.platform) {
            <article class="card channel-card">
              <div class="channel-head">
                <span class="channel-platform font-heading">{{ row.platform }}</span>
                <label class="checkbox-row">
                  <input
                    type="checkbox"
                    [disabled]="!canManage() || row.saving"
                    [ngModel]="row.isActive"
                    (ngModelChange)="updateRow(row.platform, { isActive: !!$event })" />
                  <span>Mostrar en /envivo</span>
                </label>
              </div>

              <div class="channel-fields">
                <div class="field">
                  <label [for]="'ch-label-' + row.platform">Texto del botón</label>
                  <input
                    [id]="'ch-label-' + row.platform"
                    type="text"
                    class="input"
                    maxlength="60"
                    [disabled]="!canManage() || row.saving"
                    [ngModel]="row.label"
                    (ngModelChange)="updateRow(row.platform, { label: $event })" />
                </div>

                <div class="field field-url">
                  <label [for]="'ch-url-' + row.platform">URL oficial del canal (https://...)</label>
                  <input
                    [id]="'ch-url-' + row.platform"
                    type="url"
                    class="input"
                    maxlength="1000"
                    [placeholder]="row.placeholder"
                    [disabled]="!canManage() || row.saving"
                    [ngModel]="row.channelUrl"
                    (ngModelChange)="updateRow(row.platform, { channelUrl: $event })" />
                </div>
              </div>

              @if (canManage()) {
                <div class="channel-footer">
                  @if (row.saved) {
                    <span class="saved-hint font-heading">Guardado</span>
                  }
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    [disabled]="row.saving || !row.channelUrl.trim()"
                    (click)="saveRow(row)">
                    @if (row.saving) {
                      <app-loader mode="inline" size="xs" tone="inherit" />
                    } @else {
                      Guardar {{ row.platform }}
                    }
                  </button>
                </div>
              }
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: [`
    .channels-panel {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .panel-intro {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      max-width: 72ch;
    }

    .panel-title {
      margin: 0;
      font-size: 1.25rem;
    }

    .panel-desc {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.6;
      font-size: 0.92rem;
    }

    .channels-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .channel-card {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .channel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .channel-platform {
      font-size: 1rem;
      font-weight: 700;
      color: var(--text-heading);
    }

    .channel-fields {
      display: grid;
      grid-template-columns: minmax(160px, 220px) minmax(0, 1fr);
      gap: var(--space-4);
    }

    .channel-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: var(--space-3);
    }

    .saved-hint {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--status-success-text);
    }

    @media (max-width: 720px) {
      .channel-fields {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class LiveChannelsPanelComponent implements OnInit {
  private readonly api = inject(BroadcastingApiService);

  readonly ministryId = input.required<string>();
  readonly canManage = input<boolean>(false);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly rows = signal<EditableChannelRow[]>([]);

  ngOnInit(): void {
    this.loadChannels();
  }

  private loadChannels(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.listChannels(this.ministryId()).subscribe({
      next: (items) => {
        const byPlatform = new Map<LivePlatform, LiveChannelAdmin>();
        for (const item of items) {
          byPlatform.set(item.platform, item);
        }

        const mapped: EditableChannelRow[] = DEFAULT_CHANNEL_SLOTS.map((slot) => {
          const found = byPlatform.get(slot.platform);
          return {
            platform: slot.platform,
            displayOrder: found?.displayOrder ?? slot.displayOrder,
            placeholder: slot.placeholder,
            label: found?.label ?? slot.label,
            channelUrl: found?.channelUrl ?? '',
            isActive: found?.isActive ?? false,
            saving: false,
            saved: false
          };
        });

        this.rows.set(mapped);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar los canales oficiales de transmisión.');
        this.loading.set(false);
      }
    });
  }

  protected updateRow(platform: LivePlatform, patch: Partial<EditableChannelRow>): void {
    this.rows.update((list) =>
      list.map((row) =>
        row.platform === platform ? { ...row, ...patch, saved: false } : row
      )
    );
  }

  protected saveRow(row: EditableChannelRow): void {
    const cleanUrl = row.channelUrl.trim();
    if (!cleanUrl) {
      return;
    }

    this.error.set(null);
    this.updateRow(row.platform, { saving: true, saved: false });

    this.api
      .upsertChannel(this.ministryId(), {
        platform: row.platform,
        label: row.label.trim() || row.platform,
        channelUrl: cleanUrl,
        isActive: row.isActive,
        displayOrder: row.displayOrder
      })
      .subscribe({
        next: (saved) => {
          this.rows.update((list) =>
            list.map((item) =>
              item.platform === row.platform
                ? {
                    ...item,
                    label: saved.label,
                    channelUrl: saved.channelUrl,
                    isActive: saved.isActive,
                    saving: false,
                    saved: true
                  }
                : item
            )
          );
        },
        error: () => {
          this.error.set(`No se pudo guardar el canal ${row.platform}. Verifica que la URL comience con https://.`);
          this.updateRow(row.platform, { saving: false, saved: false });
        }
      });
  }
}
