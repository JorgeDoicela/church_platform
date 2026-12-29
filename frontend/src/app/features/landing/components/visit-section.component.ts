import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ThemeService } from '../../../core/services/theme.service';
import { VisitMap3dComponent } from '../../../shared/components/visit-map-3d/visit-map-3d.component';
import { VisitInfo } from '../models/landing.models';

type MapViewMode = 'google' | '3d';

@Component({
  selector: 'app-visit-section',
  standalone: true,
  imports: [VisitMap3dComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './visit-section.component.scss',
  template: `
    <div class="visit-layout">
      <header class="public-section-header">
        <span class="public-eyebrow">{{ info().eyebrow }}</span>
        <h2 id="visit-heading" class="public-heading">{{ info().title }}</h2>
      </header>

      <div class="visit-body">
        <div class="visit-info-bar">
          <dl class="visit-details">
            <div class="visit-detail">
              <dt class="detail-label">Dirección</dt>
              <dd class="detail-value">
                <a [href]="info().mapsUrl" target="_blank" rel="noopener noreferrer">
                  {{ info().address }}
                </a>
              </dd>
            </div>

            <div class="visit-detail">
              <dt class="detail-label">Horarios</dt>
              <dd class="detail-value schedule-list">
                @for (item of scheduleItems(); track item; let last = $last) {
                  <span class="schedule-item">{{ item }}</span>@if (!last) {<span class="schedule-sep" aria-hidden="true"> &middot; </span>}
                }
              </dd>
            </div>
          </dl>

          <div class="visit-cta">
            <a
              class="btn btn-secondary"
              [href]="info().directionsUrl ?? info().mapsUrl"
              target="_blank"
              rel="noopener noreferrer">
              Cómo llegar
            </a>
          </div>
        </div>

        <div class="map-stage">
        <div class="map-grid-bg" aria-hidden="true"></div>

        <div class="map-mode-switch surface-glass-card" role="tablist" aria-label="Tipo de mapa">
          <button
            type="button"
            role="tab"
            class="map-mode-btn"
            [class.is-active]="mapMode() === 'google'"
            [attr.aria-selected]="mapMode() === 'google'"
            (click)="mapMode.set('google')">
            Google Maps
          </button>
          <button
            type="button"
            role="tab"
            class="map-mode-btn"
            [class.is-active]="mapMode() === '3d'"
            [attr.aria-selected]="mapMode() === '3d'"
            (click)="mapMode.set('3d')">
            Mapa 3D
          </button>
        </div>

        @if (mapMode() === '3d') {
          @defer (on viewport) {
            <app-visit-map-3d
              class="map-3d-view"
              [theme]="themeService.theme()"
              label="Iglesia Bautista Soberano Señor" />
          } @placeholder {
            <div class="map-3d-placeholder" aria-hidden="true"></div>
          }
        } @else if (safeEmbedUrl(); as embedUrl) {
          <iframe
            class="map-frame"
            [src]="embedUrl"
            title="Mapa interactivo de ubicación — Iglesia Bautista Soberano Señor"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen></iframe>
        }
        </div>
      </div>
    </div>
  `
})
export class VisitSectionComponent {
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly themeService = inject(ThemeService);

  readonly info = input.required<VisitInfo>();
  protected readonly mapMode = signal<MapViewMode>('google');

  protected readonly scheduleItems = computed<readonly string[]>(() =>
    this.info()
      .scheduleSummary.split('·')
      .map((part) => part.trim())
      .filter((part) => part.length > 0)
  );

  readonly safeEmbedUrl = computed<SafeResourceUrl | null>(() => {
    const rawUrl = this.info().mapEmbedUrl?.trim();
    if (!rawUrl) {
      return null;
    }

    const isAllowedGoogleMapsUrl =
      rawUrl.startsWith('https://maps.google.com/maps?') ||
      rawUrl.startsWith('https://www.google.com/maps/embed');

    if (!isAllowedGoogleMapsUrl) {
      return null;
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);
  });
}
