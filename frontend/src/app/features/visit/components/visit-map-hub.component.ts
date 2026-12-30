import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { VisitMap3dComponent } from '../../../shared/components/visit-map-3d/visit-map-3d.component';
import { TransportModeId, VisitPageContent } from '../models/visit.models';

type MapViewMode = 'google' | '3d';

@Component({
  selector: 'app-visit-map-hub',
  standalone: true,
  imports: [VisitMap3dComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hub-grid">
      <div class="map-panel">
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
              [theme]="theme()"
              [label]="content().churchFullName"
              overlayLayout="landing" />
          } @placeholder {
            <div class="map-placeholder" aria-hidden="true"></div>
          }
        } @else {
          <iframe
            class="map-frame"
            [src]="safeEmbedUrl()"
            [title]="'Mapa interactivo — ' + content().churchFullName"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen></iframe>
        }
      </div>

      <aside class="guide-panel" aria-label="Guía paso a paso de cómo llegar">
        <div class="guide-top">
          <span class="public-eyebrow">GUÍA DE LLEGADA</span>
          <h3 class="guide-heading">Cómo encontrarnos</h3>
          <p class="guide-address">{{ content().addressFull }}</p>
        </div>

        <div class="mode-tabs" role="tablist" aria-label="Medio de transporte">
          @for (guide of content().transportGuides; track guide.id) {
            <button
              type="button"
              role="tab"
              class="mode-tab"
              [class.is-active]="activeTransport() === guide.id"
              [attr.aria-selected]="activeTransport() === guide.id"
              (click)="activeTransport.set(guide.id)">
              {{ guide.label }}
            </button>
          }
        </div>

        @if (selectedGuide(); as guide) {
          <ol class="steps-list">
            @for (step of guide.steps; track step.title) {
              <li class="step-item">
                <strong class="step-title">{{ step.title }}</strong>
                <p class="step-detail">{{ step.detail }}</p>
              </li>
            }
          </ol>
        }

        <div class="guide-footer">
          <a
            class="btn btn-primary btn-sm"
            [href]="content().googleDirectionsUrl"
            target="_blank"
            rel="noopener noreferrer">
            <span>Ruta en Google Maps</span>
            <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </a>
          <a
            class="btn btn-secondary btn-sm"
            [href]="content().wazeUrl"
            target="_blank"
            rel="noopener noreferrer">
            Abrir en Waze
          </a>
          <button type="button" class="btn btn-secondary btn-sm" (click)="copyCoordsRequested.emit()">
            {{ coordsCopied() ? 'GPS copiado' : 'Copiar GPS' }}
          </button>
        </div>
      </aside>
    </div>
  `,
  styles: [`
    .hub-grid {
      width: 100%;
      max-width: 1340px;
      margin-inline: auto;
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.85fr);
      gap: clamp(1.75rem, 3.5vw, 3rem);
      align-items: stretch;
    }

    .map-panel {
      position: relative;
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-elevated);
      border: 1px solid color-mix(in srgb, var(--border-subtle) 72%, transparent);
      overflow: hidden;
      min-height: clamp(560px, 66vh, 680px);
      background-color: var(--surface-canvas);
    }

    .map-frame,
    .map-3d-view,
    .map-placeholder {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }

    .map-mode-switch {
      position: absolute;
      top: var(--space-4);
      right: var(--space-4);
      z-index: 5;
      display: inline-grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      padding: 0;
      overflow: hidden;
      border-radius: var(--radius-pill);
    }

    .map-mode-btn {
      width: 100%;
      border: 0;
      background: transparent;
      color: var(--text-secondary);
      padding: 0.52rem 1rem;
      border-radius: var(--radius-pill);
      font-family: var(--font-heading);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      white-space: nowrap;
      cursor: pointer;
      transition: background-color var(--transition-fast), color var(--transition-fast);
    }

    .map-mode-btn:hover:not(.is-active) {
      color: var(--text-primary);
      background: var(--surface-elevated);
    }

    .map-mode-btn.is-active {
      background-color: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    :host-context([data-theme='dark']) .map-frame {
      filter: invert(92%) hue-rotate(180deg) brightness(94%) contrast(92%) saturate(85%);
    }

    .guide-panel {
      padding: var(--space-2) 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .guide-top {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .guide-heading {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.35rem, 2vw, 1.65rem);
      font-weight: 700;
      letter-spacing: var(--tracking-heading);
      color: var(--text-heading);
    }

    .guide-address {
      margin: 0;
      font-size: 0.9rem;
      line-height: 1.55;
      color: var(--text-secondary);
    }

    .mode-tabs {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .mode-tab {
      padding: 0.45rem 1rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: transparent;
      color: var(--text-secondary);
      font-family: var(--font-heading);
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast);
    }

    .mode-tab:hover:not(.is-active) {
      border-color: var(--accent-primary);
      color: var(--text-primary);
    }

    .mode-tab.is-active {
      background-color: var(--accent-primary);
      border-color: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    .steps-list {
      list-style: none;
      margin: 0;
      padding: 0;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    .step-item {
      padding: var(--space-4) 0;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }

    .step-title {
      font-family: var(--font-heading);
      font-size: 0.94rem;
      font-weight: 700;
      color: var(--text-heading);
    }

    .step-detail {
      margin: 0;
      font-size: 0.9rem;
      line-height: 1.65;
      color: var(--text-secondary);
    }

    .guide-footer {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
      padding-top: var(--space-2);
    }

    .btn-arrow {
      width: 15px;
      height: 15px;
    }

    @media (max-width: 1024px) {
      .hub-grid {
        grid-template-columns: 1fr;
      }

      .map-panel {
        min-height: clamp(500px, 64svh, 620px);
      }
    }

    @media (max-width: 640px) {
      .map-panel {
        min-height: 0;
        border-radius: var(--radius-lg);
      }

      .map-frame,
      .map-3d-view,
      .map-placeholder {
        position: relative;
        inset: auto;
        height: clamp(540px, 74svh, 680px);
      }

      .map-mode-switch {
        top: var(--space-3);
        right: var(--space-3);
      }

      .map-mode-btn {
        padding: 0.38rem 0.78rem;
        font-size: 0.72rem;
      }

      .guide-panel {
        gap: var(--space-4);
      }
    }
  `]
})
export class VisitMapHubComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly content = input.required<VisitPageContent>();
  readonly theme = input<'light' | 'dark'>('light');
  readonly coordsCopied = input(false);
  readonly copyCoordsRequested = output<void>();

  protected readonly mapMode = signal<MapViewMode>('google');
  protected readonly activeTransport = signal<TransportModeId>('car');

  protected readonly safeEmbedUrl = computed<SafeResourceUrl>(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.content().googleEmbedUrl)
  );

  protected readonly selectedGuide = computed(
    () =>
      this.content().transportGuides.find((g) => g.id === this.activeTransport()) ??
      this.content().transportGuides[0] ??
      null
  );
}
