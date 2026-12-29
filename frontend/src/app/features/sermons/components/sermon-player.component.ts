import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { PublicSermonDetail } from '../models/sermons.models';
import { SafeSermonEmbedUrlPipe } from '../pipes/safe-sermon-embed-url.pipe';
import { DEFAULT_SERMON_COVER, isAllowedSermonEmbedUrl } from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-player',
  standalone: true,
  imports: [SafeSermonEmbedUrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="player-shell stack">
      @if (canEmbed()) {
        <div class="video-frame-wrapper">
          <iframe
            class="video-iframe"
            [src]="sermon().videoEmbedUrl | safeSermonEmbedUrl"
            [title]="'Reproductor de sermón: ' + sermon().title"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
            loading="eager"
            referrerpolicy="strict-origin-when-cross-origin">
          </iframe>
        </div>
      } @else {
        <div class="cover-fallback">
          <img
            class="cover-image"
            [src]="coverUrl()"
            [alt]="sermon().title"
            decoding="async" />
          @if (sermon().videoUrl; as videoUrl) {
            <a
              class="stage-center-play"
              [class.play-facebook]="sermon().videoPlatform === 'Facebook'"
              [href]="videoUrl"
              target="_blank"
              rel="noopener noreferrer"
              [attr.aria-label]="'Reproducir en ' + externalPlatformName()">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
                <path d="M8 5.14v14l11-7-11-7z"/>
              </svg>
            </a>

            <div class="stage-corner-bar">
              <button
                type="button"
                class="stage-icon-btn"
                [attr.aria-label]="copied() ? 'Enlace copiado' : 'Copiar enlace'"
                [title]="copied() ? 'Enlace copiado' : 'Copiar enlace'"
                (click)="copyVideoUrl(videoUrl)">
                @if (copied()) {
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                } @else {
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                }
              </button>

              <a
                class="stage-watch-pill"
                [href]="videoUrl"
                target="_blank"
                rel="noopener noreferrer">
                <span>Ver en</span>
                @switch (sermon().videoPlatform) {
                  @case ('Facebook') {
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>
                    </svg>
                  }
                  @case ('YouTube') {
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                  }
                }
                <strong>{{ externalPlatformName() }}</strong>
              </a>
            </div>
            @if (copied()) {
              <div class="copy-toast" role="status" aria-live="polite">
                El enlace se copió en el portapapeles
              </div>
            }
          }
        </div>
      }

      @if (sermon().audioUrl; as audioUrl) {
        <div class="card audio-bar">
          <div class="audio-meta">
            <span class="eyebrow">Versión en audio</span>
            <span class="text-muted">Escucha este sermón en formato solo audio</span>
          </div>
          <audio class="audio-control" controls preload="metadata" [src]="audioUrl">
            Tu navegador no soporta la reproducción de audio integrada.
          </audio>
        </div>
      }
    </div>
  `,
  styles: [`
    .video-frame-wrapper {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-md);
    }

    .video-iframe {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }

    .cover-fallback {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-md);
    }

    .cover-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .stage-corner-bar {
      position: absolute;
      left: var(--space-4);
      right: var(--space-4);
      bottom: var(--space-4);
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      pointer-events: none;
    }

    .stage-center-play {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      z-index: 2;
      width: 68px;
      height: 48px;
      border-radius: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: rgba(15, 23, 42, 0.84);
      color: #ffffff;
      text-decoration: none;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
      transition: transform 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
    }

    .stage-center-play.play-facebook { background: #1877f2; }

    .stage-center-play:hover,
    .stage-center-play:focus-visible {
      color: #ffffff;
      transform: translate(-50%, -50%) scale(1.07);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.36);
    }

    .stage-center-play {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      z-index: 2;
      width: 68px;
      height: 48px;
      border-radius: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: rgba(15, 23, 42, 0.84);
      color: #ffffff;
      text-decoration: none;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
      transition: transform 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
    }

    .stage-center-play.play-facebook { background: #1877f2; }

    .stage-center-play:hover,
    .stage-center-play:focus-visible {
      color: #ffffff;
      transform: translate(-50%, -50%) scale(1.07);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.36);
    }

    .stage-icon-btn,
    .stage-watch-pill {
      pointer-events: auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #ffffff;
      text-decoration: none;
      cursor: pointer;
      transition: background-color 160ms ease, transform 160ms ease;
    }

    .stage-icon-btn {
      width: 44px;
      height: 44px;
      padding: 0;
      border-radius: 50%;
    }

    .stage-watch-pill {
      gap: 0.45rem;
      padding: 0 1.2rem;
      border-radius: var(--radius-pill);
      font: 500 0.92rem/1 var(--font-heading);
      letter-spacing: 0.01em;
    }

    .stage-watch-pill strong {
      font-weight: 700;
    }

    .stage-icon-btn:hover,
    .stage-icon-btn:focus-visible,
    .stage-watch-pill:hover,
    .stage-watch-pill:focus-visible {
      color: #ffffff;
      background: rgba(15, 23, 42, 0.9);
      border-color: rgba(255, 255, 255, 0.32);
      transform: translateY(-1px);
    }

    .copy-toast {
      position: absolute;
      left: 0;
      bottom: 0;
      z-index: 3;
      padding: 0.85rem 1.35rem;
      background: rgba(10, 14, 24, 0.94);
      color: #ffffff;
      font: 500 0.9rem/1.3 var(--font-body);
      border-top-right-radius: var(--radius-md);
    }

    .audio-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .audio-meta {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .audio-control {
      flex: 1;
      min-width: 0;
      width: 100%;
      max-width: 520px;
    }
  `]
})
export class SermonPlayerComponent {
  readonly sermon = input.required<PublicSermonDetail>();
  protected readonly copied = signal(false);

  protected readonly canEmbed = computed(() => isAllowedSermonEmbedUrl(this.sermon().videoEmbedUrl));
  protected readonly coverUrl = computed(() => this.sermon().thumbnailUrl || DEFAULT_SERMON_COVER);
  protected readonly externalPlatformName = computed(() => {
    switch (this.sermon().videoPlatform) {
      case 'Facebook':
        return 'Facebook';
      case 'YouTube':
        return 'YouTube';
      case 'Vimeo':
        return 'Vimeo';
      default:
        return 'video externo';
    }
  });

  protected copyVideoUrl(url: string): void {
    void navigator.clipboard?.writeText(url);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}
