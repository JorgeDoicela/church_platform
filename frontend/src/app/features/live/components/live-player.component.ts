import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { LivePlatform, PublicBroadcast, PublicPlatformLink } from '../models/live.models';
import { SafeEmbedUrlPipe } from '../pipes/safe-embed-url.pipe';

@Component({
  selector: 'app-live-player',
  standalone: true,
  imports: [SafeEmbedUrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="player-shell">
      <div class="stage-grid" [class.with-chat]="chatVisible() && canShowYouTubeChat()">
        <div class="video-frame-wrap">
          @if (activeLink(); as link) {
            @if (link.supportsEmbed && resolvedEmbedUrl(); as embedUrl) {
              @if (embedUrl | safeEmbedUrl; as safeUrl) {
                <iframe
                  class="video-iframe"
                  [src]="safeUrl"
                  [title]="broadcast().title + ' — ' + link.platform"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerpolicy="strict-origin-when-cross-origin"
                  allowfullscreen></iframe>
              }
            } @else {
              <div class="native-stage">
                @if (broadcast().thumbnailUrl; as posterUrl) {
                  <img
                    class="native-poster"
                    [src]="posterUrl"
                    [alt]="broadcast().title"
                    decoding="async" />
                } @else {
                  <div class="native-empty">
                    <span class="native-kicker font-heading">
                      {{ link.platform }} · {{ broadcast().status === 'Live' ? 'EN VIVO' : 'VIDEO OFICIAL' }}
                    </span>
                    <h2 class="native-title">{{ broadcast().title }}</h2>
                  </div>
                }

                <a
                  class="stage-center-play"
                  [class.play-facebook]="link.platform === 'Facebook'"
                  [class.play-tiktok]="link.platform === 'TikTok'"
                  [href]="link.originalUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  [attr.aria-label]="'Reproducir en ' + link.platform"
                  (click)="externalOpened.emit(link.platform)">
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
                    (click)="copyDirectUrl(link.originalUrl)">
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
                    [href]="link.originalUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    (click)="externalOpened.emit(link.platform)">
                    <span>Ver en</span>
                    @switch (link.platform) {
                      @case ('Facebook') {
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                          <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>
                        </svg>
                      }
                      @case ('TikTok') {
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
                          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                        </svg>
                      }
                      @case ('YouTube') {
                        <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
                          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                        </svg>
                      }
                    }
                    <strong>{{ link.platform }}</strong>
                  </a>
                </div>

                @if (copied()) {
                  <div class="copy-toast" role="status" aria-live="polite">
                    El enlace se copió en el portapapeles
                  </div>
                }
              </div>
            }
          } @else {
            <div class="native-card">
              <h2 class="native-title">Sin enlace de transmisión configurado</h2>
              <p class="native-copy">Pronto habilitaremos el enlace para esta transmisión.</p>
            </div>
          }
        </div>

        @if (chatVisible() && canShowYouTubeChat() && youTubeChatUrl(); as chatUrl) {
          @if (chatUrl | safeEmbedUrl; as safeChat) {
            <aside class="chat-panel" aria-label="Chat en vivo de YouTube">
              <iframe
                class="chat-iframe"
                [src]="safeChat"
                title="Chat en vivo de YouTube"
                referrerpolicy="strict-origin-when-cross-origin"></iframe>
            </aside>
          }
        }
      </div>

      <div class="player-toolbar">
        <div class="platform-switcher" role="tablist" aria-label="Seleccionar plataforma de transmisión">
          @for (link of broadcast().platformLinks; track link.id) {
            <button
              type="button"
              role="tab"
              class="platform-pill"
              [class.active]="selectedPlatform() === link.platform"
              [attr.aria-selected]="selectedPlatform() === link.platform"
              (click)="selectPlatform(link.platform)">
              {{ link.platform }}
            </button>
          }
        </div>

        @if (canShowYouTubeChat()) {
          <div class="toolbar-actions">
            <button
              type="button"
              class="btn btn-secondary"
              (click)="chatVisible.set(!chatVisible())">
              {{ chatVisible() ? 'Ocultar chat' : 'Chat en vivo' }}
            </button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .player-shell { display: flex; flex-direction: column; gap: var(--space-3); }

    .stage-grid { display: grid; grid-template-columns: 1fr; gap: var(--space-4); }
    .stage-grid.with-chat { grid-template-columns: minmax(0, 1fr) 360px; }

    .video-frame-wrap {
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background: #000;
      box-shadow: var(--shadow-md);
    }

    .video-iframe, .chat-iframe { width: 100%; height: 100%; border: 0; display: block; }

    .native-stage {
      position: relative;
      width: 100%;
      height: 100%;
      background-color: var(--surface-canvas);
      overflow: hidden;
    }

    .native-poster {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center center;
      display: block;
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
    .stage-center-play.play-tiktok { background: #111827; box-shadow: -2px 0 0 #25f4ee, 2px 0 0 #fe2c55, 0 8px 24px rgba(0, 0, 0, 0.32); }

    .stage-center-play:hover,
    .stage-center-play:focus-visible {
      color: #ffffff;
      transform: translate(-50%, -50%) scale(1.07);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.36);
    }

    .stage-center-play.play-tiktok:hover {
      box-shadow: -2px 0 0 #25f4ee, 2px 0 0 #fe2c55, 0 12px 28px rgba(0, 0, 0, 0.42);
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

    .native-empty {
      width: 100%;
      height: 100%;
      padding: var(--space-8);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      gap: var(--space-3);
    }

    .native-kicker { font-size: 0.74rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: var(--accent-gold-text); }
    .native-title { margin: 0; color: var(--text-heading); font-size: clamp(1.25rem, 2.4vw, 1.85rem); line-height: 1.15; }

    .chat-panel {
      border-radius: var(--radius-xl);
      overflow: hidden;
      border: 1px solid var(--border-subtle);
      background: var(--surface-canvas);
      min-height: 460px;
    }

    .player-toolbar {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      padding-top: var(--space-1);
    }

    .platform-switcher, .toolbar-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); align-items: center; }

    .platform-pill {
      min-height: 44px;
      padding: .68rem 1.45rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: var(--surface-canvas);
      color: var(--text-secondary);
      font: 700 .92rem/1 var(--font-heading);
      cursor: pointer;
      transition: var(--transition-fast);
    }

    .platform-pill:hover { border-color: var(--accent-primary); color: var(--text-heading); }
    .platform-pill.active { background: var(--accent-primary); border-color: var(--accent-primary); color: var(--accent-on-primary); }

    @media (max-width: 1024px) {
      .stage-grid.with-chat { grid-template-columns: 1fr; }
      .chat-panel { height: 420px; }
    }
  `]
})
export class LivePlayerComponent {
  readonly broadcast = input.required<PublicBroadcast>();
  readonly startSeconds = input<number | null>(null);

  readonly platformChanged = output<LivePlatform>();
  readonly externalOpened = output<LivePlatform>();

  protected readonly selectedPlatform = signal<LivePlatform | null>(null);
  protected readonly chatVisible = signal(false);
  protected readonly copied = signal(false);

  protected readonly activeLink = computed<PublicPlatformLink | null>(() => {
    const links = this.broadcast().platformLinks;
    if (links.length === 0) return null;

    const chosen = this.selectedPlatform();
    if (chosen) {
      const match = links.find((l) => l.platform === chosen);
      if (match) return match;
    }

    return links.find((l) => l.isPrimary) ?? links[0];
  });

  protected readonly resolvedEmbedUrl = computed<string | null>(() => {
    const link = this.activeLink();
    if (!link?.embedUrl) return null;

    const start = this.startSeconds();
    if (link.platform === 'YouTube' && start !== null && start > 0) {
      const sep = link.embedUrl.includes('?') ? '&' : '?';
      return `${link.embedUrl}${sep}start=${Math.floor(start)}&autoplay=1`;
    }

    return link.embedUrl;
  });

  protected readonly canShowYouTubeChat = computed(() => {
    const link = this.activeLink();
    return (
      this.broadcast().status === 'Live' &&
      link !== null &&
      link.platform === 'YouTube' &&
      link.chatEnabled &&
      Boolean(link.externalVideoId)
    );
  });

  protected readonly youTubeChatUrl = computed<string | null>(() => {
    const link = this.activeLink();
    if (!link?.externalVideoId || typeof window === 'undefined') {
      return null;
    }
    const domain = encodeURIComponent(window.location.hostname);
    return `https://www.youtube.com/live_chat?v=${encodeURIComponent(link.externalVideoId)}&embed_domain=${domain}`;
  });

  constructor() {
    effect(() => {
      const links = this.broadcast().platformLinks;
      const primary = links.find((l) => l.isPrimary) ?? links[0] ?? null;
      this.selectedPlatform.set(primary?.platform ?? null);
      this.chatVisible.set(false);
    });
  }

  protected selectPlatform(platform: LivePlatform): void {
    this.selectedPlatform.set(platform);
    this.platformChanged.emit(platform);
  }

  protected copyDirectUrl(url: string): void {
    void navigator.clipboard?.writeText(url);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}
