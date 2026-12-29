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
              <div class="native-card" [class.has-poster]="!!broadcast().thumbnailUrl">
                @if (broadcast().thumbnailUrl; as posterUrl) {
                  <img
                    class="native-poster"
                    [src]="posterUrl"
                    [alt]="broadcast().title"
                    decoding="async" />
                  <div class="native-scrim" aria-hidden="true"></div>
                }
                <div class="native-body">
                  <span class="native-kicker font-heading">
                    {{ link.platform }} · {{ broadcast().status === 'Live' ? 'EN VIVO' : 'VIDEO OFICIAL' }}
                  </span>
                  <h2 class="native-title">{{ broadcast().title }}</h2>
                  <p class="native-copy">
                    Disponible directamente en la página oficial de {{ link.platform }} para una reproducción sin restricciones.
                  </p>
                  <div class="native-actions">
                    <a
                      class="btn btn-gold"
                      [href]="link.originalUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      (click)="externalOpened.emit(link.platform)">
                      {{ broadcast().status === 'Live' ? 'Ver en vivo en ' + link.platform : 'Ver en ' + link.platform }}
                    </a>
                    <button type="button" class="btn btn-glass-dark" (click)="copyDirectUrl(link.originalUrl)">
                      {{ copied() ? 'Enlace copiado' : 'Copiar enlace' }}
                    </button>
                  </div>
                </div>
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

        <div class="toolbar-actions">
          @if (canShowYouTubeChat()) {
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              (click)="chatVisible.set(!chatVisible())">
              {{ chatVisible() ? 'Ocultar chat' : 'Chat en vivo' }}
            </button>
          }
          @if (activeLink(); as link) {
            <a
              class="btn btn-secondary btn-sm"
              [href]="link.originalUrl"
              target="_blank"
              rel="noopener noreferrer"
              (click)="externalOpened.emit(link.platform)">
              <span>Abrir en {{ link.platform }}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="14" height="14" aria-hidden="true">
                <path d="M14 5h5v5M10 14 19 5M19 14v5H5V5h5" />
              </svg>
            </a>
          }
        </div>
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

    .native-card {
      position: relative;
      width: 100%;
      height: 100%;
      padding: clamp(1.5rem, 4vw, 3rem);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: flex-start;
      background: radial-gradient(circle at 50% 35%, rgba(115, 198, 240, .14), transparent 60%), var(--brand-navy);
      color: var(--brand-white);
      overflow: hidden;
    }

    .native-poster,
    .native-scrim {
      position: absolute;
      inset: 0;
    }

    .native-poster {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 25%;
    }

    .native-scrim {
      background:
        linear-gradient(to top, rgba(var(--scrim-rgb), .92) 0%, rgba(var(--scrim-rgb), .42) 48%, rgba(var(--scrim-rgb), .24) 100%),
        linear-gradient(90deg, rgba(var(--brand-navy-rgb), .72) 0%, transparent 65%);
      pointer-events: none;
    }

    .native-body {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
      max-width: 680px;
    }

    .native-kicker { font-size: 0.74rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: var(--brand-gold); }
    .native-title { margin: 0; color: var(--brand-white); font-size: clamp(1.25rem, 2.5vw, 1.95rem); line-height: 1.15; }
    .native-copy { margin: 0; color: rgba(255, 255, 255, .82); max-width: 52ch; line-height: 1.55; font-size: 0.92rem; }
    .native-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); padding-top: var(--space-1); }

    .chat-panel {
      border-radius: var(--radius-xl);
      overflow: hidden;
      border: 1px solid var(--border-subtle);
      background: var(--surface-canvas);
      min-height: 460px;
    }

    .player-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      padding-top: var(--space-1);
    }

    .platform-switcher, .toolbar-actions { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }

    .platform-pill {
      padding: .46rem 1.05rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: var(--surface-canvas);
      color: var(--text-secondary);
      font: 600 .8rem/1 var(--font-heading);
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
