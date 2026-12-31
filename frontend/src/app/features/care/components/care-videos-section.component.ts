import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  CARE_CATEGORY_LABELS,
  CARE_VIDEO_PLATFORM_LABELS,
  CareGuideCategory,
  CareVideoPlatform,
  PublicCareVideo
} from '../models/care.models';

const ALLOWED_EMBED_PREFIXES: readonly string[] = [
  'https://www.youtube-nocookie.com/embed/',
  'https://player.vimeo.com/video/',
  'https://www.tiktok.com/embed/v2/'
];

@Component({
  selector: 'app-care-videos-section',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closePlayer()'
  },
  template: `
    @if (videos().length > 0) {
      <div class="videos-shell stack-lg">
        @if (showHeader()) {
          <div class="public-section-header">
            <span class="public-eyebrow">{{ eyebrow() }}</span>
            <h2 [id]="headingId()" class="public-heading">{{ heading() }}</h2>
            @if (subtitle()) {
              <p class="public-subtitle">{{ subtitle() }}</p>
            }
          </div>
        }

        <div class="videos-grid">
          @for (video of videos(); track video.id) {
            <article class="video-card">
              <div class="video-poster" [class.is-vertical]="video.isVertical">
                @if (video.thumbnailUrl) {
                  <img
                    class="poster-img"
                    [src]="video.thumbnailUrl"
                    [alt]="video.title"
                    loading="lazy"
                    decoding="async" />
                } @else {
                  <div class="poster-fallback">
                    <span class="poster-platform font-heading">{{ platformLabel(video.platform) }}</span>
                  </div>
                }

                <div class="poster-overlay">
                  @if (video.supportsEmbed && video.embedUrl) {
                    <button
                      type="button"
                      class="play-btn"
                      [attr.aria-label]="'Reproducir ' + video.title"
                      (click)="openPlayer(video)">
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </button>
                  } @else {
                    <a
                      class="play-btn"
                      [href]="video.normalizedUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      [attr.aria-label]="'Ver ' + video.title + ' en ' + platformLabel(video.platform)">
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </a>
                  }
                </div>
              </div>

              <div class="video-body">
                <div class="video-meta">
                  <span class="public-eyebrow video-cat">{{ categoryLabel(video.category) }}</span>
                  <span class="video-platform">
                    {{ platformLabel(video.platform) }}
                    @if (video.durationLabel && video.durationLabel.toLowerCase() !== platformLabel(video.platform).toLowerCase()) {
                      · {{ video.durationLabel }}
                    }
                  </span>
                </div>

                <h3 class="video-title">{{ video.title }}</h3>

                @if (video.description) {
                  <p class="video-desc">{{ video.description }}</p>
                }

                <div class="video-footer">
                  @if (video.speakerName) {
                    <span class="video-speaker">{{ video.speakerName }}</span>
                  } @else {
                    <span></span>
                  }

                  @if (video.supportsEmbed && video.embedUrl) {
                    <button type="button" class="video-action" (click)="openPlayer(video)">
                      Ver video →
                    </button>
                  } @else {
                    <a
                      class="video-action"
                      [href]="video.normalizedUrl"
                      target="_blank"
                      rel="noopener noreferrer">
                      Ver en {{ platformLabel(video.platform) }} →
                    </a>
                  }
                </div>
              </div>
            </article>
          }
        </div>
      </div>
    }

    @if (activeVideo(); as current) {
      <div class="video-modal-backdrop" role="dialog" aria-modal="true" [attr.aria-label]="current.title" (click)="closePlayer()">
        <div
          class="video-modal-panel"
          [class.is-vertical]="current.isVertical"
          (click)="$event.stopPropagation()">
          <div class="video-modal-header">
            <div class="video-modal-titles">
              <span class="public-eyebrow">{{ platformLabel(current.platform) }}</span>
              <h3 class="video-modal-title">{{ current.title }}</h3>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" (click)="closePlayer()">
              Cerrar
            </button>
          </div>

          @if (safeEmbedUrl(); as safeUrl) {
            <div class="video-frame-wrap" [class.is-vertical]="current.isVertical">
              <iframe
                class="video-iframe"
                [src]="safeUrl"
                [title]="current.title"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen>
              </iframe>
            </div>
          }

          <div class="video-modal-footer">
            <a
              class="video-external-link"
              [href]="current.normalizedUrl"
              target="_blank"
              rel="noopener noreferrer">
              Abrir en {{ platformLabel(current.platform) }} →
            </a>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
    }

    .videos-shell {
      width: 100%;
      max-width: 1220px;
      margin-inline: auto;
    }

    .videos-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--space-6);
    }

    .video-card {
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

    .video-card:hover {
      border-color: var(--border-strong);
      box-shadow: var(--shadow-sm);
    }

    .video-poster {
      position: relative;
      aspect-ratio: 16 / 9;
      background-color: var(--surface-sidebar);
      overflow: hidden;
    }

    .poster-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .poster-fallback {
      width: 100%;
      height: 100%;
      display: grid;
      place-items: center;
      background: linear-gradient(135deg, var(--surface-sidebar) 0%, #0d295e 100%);
    }

    .poster-platform {
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.82);
    }

    .poster-overlay {
      position: absolute;
      inset: 0;
      background: rgba(7, 26, 63, 0.24);
      display: grid;
      place-items: center;
      transition: background-color var(--transition-fast);
    }

    .video-card:hover .poster-overlay {
      background: rgba(7, 26, 63, 0.36);
    }

    .play-btn {
      width: 52px;
      height: 52px;
      border-radius: var(--radius-pill);
      border: 1px solid rgba(255, 255, 255, 0.45);
      background: rgba(7, 26, 63, 0.72);
      color: #ffffff;
      display: grid;
      place-items: center;
      cursor: pointer;
      backdrop-filter: blur(8px);
      transition: transform var(--transition-fast), background-color var(--transition-fast);
    }

    .play-btn:hover {
      transform: scale(1.06);
      background: var(--brand-navy);
    }

    .play-btn svg {
      width: 22px;
      height: 22px;
      margin-left: 2px;
    }

    .video-body {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      flex: 1;
    }

    .video-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .video-cat {
      text-transform: uppercase;
    }

    .video-platform {
      font-size: 0.78rem;
      color: var(--text-secondary);
      font-weight: 500;
    }

    .video-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.08rem;
      font-weight: 700;
      line-height: 1.32;
      color: var(--text-heading);
    }

    .video-desc {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.58;
      color: var(--text-secondary);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .video-footer {
      margin-top: auto;
      padding-top: var(--space-3);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .video-speaker {
      font-size: 0.82rem;
      color: var(--text-secondary);
    }

    .video-action {
      appearance: none;
      background: transparent;
      border: 0;
      padding: 0;
      font-family: var(--font-heading);
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--text-heading);
      text-decoration: none;
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .video-action:hover {
      color: var(--accent-link);
    }

    .video-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1200;
      background: rgba(4, 15, 38, 0.74);
      backdrop-filter: blur(6px);
      display: grid;
      place-items: center;
      padding: var(--space-4);
    }

    .video-modal-panel {
      width: 100%;
      max-width: 880px;
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-xl);
      padding: var(--space-5);
      box-shadow: var(--shadow-elevated);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .video-modal-panel.is-vertical {
      max-width: 440px;
    }

    .video-modal-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-4);
    }

    .video-modal-titles {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .video-modal-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.15rem;
      color: var(--text-heading);
    }

    .video-frame-wrap {
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-md);
      overflow: hidden;
      background-color: #000000;
    }

    .video-frame-wrap.is-vertical {
      aspect-ratio: 9 / 16;
      max-height: 70vh;
      margin-inline: auto;
    }

    .video-iframe {
      width: 100%;
      height: 100%;
      border: 0;
      display: block;
    }

    .video-modal-footer {
      display: flex;
      justify-content: flex-end;
    }

    .video-external-link {
      font-family: var(--font-heading);
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--accent-link);
      text-decoration: none;
    }

    .video-external-link:hover {
      text-decoration: underline;
    }

    @media (max-width: 1024px) {
      .videos-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .videos-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CareVideosSectionComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly videos = input.required<readonly PublicCareVideo[]>();
  readonly showHeader = input<boolean>(true);
  readonly headingId = input<string>('care-videos-heading');
  readonly eyebrow = input<string>('DEVOCIONALES Y PALABRAS DE ALIENTO');
  readonly heading = input<string>('Videos cortos para tu semana');
  readonly subtitle = input<string>('Mensajes breves de la Biblia compartidos en nuestras redes para animarte en medio de la prueba.');

  protected readonly activeVideo = signal<PublicCareVideo | null>(null);

  protected readonly safeEmbedUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.activeVideo()?.embedUrl;
    if (!url || !ALLOWED_EMBED_PREFIXES.some((prefix) => url.startsWith(prefix))) {
      return null;
    }
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });

  protected openPlayer(video: PublicCareVideo): void {
    this.activeVideo.set(video);
  }

  protected closePlayer(): void {
    if (this.activeVideo()) {
      this.activeVideo.set(null);
    }
  }

  protected categoryLabel(category: CareGuideCategory): string {
    return (CARE_CATEGORY_LABELS[category] ?? category).toUpperCase();
  }

  protected platformLabel(platform: CareVideoPlatform): string {
    return CARE_VIDEO_PLATFORM_LABELS[platform] ?? platform;
  }
}
