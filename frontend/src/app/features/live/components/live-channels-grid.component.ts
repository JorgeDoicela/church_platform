import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LivePlatform, PublicLiveChannel } from '../models/live.models';

export interface LiveChannelCardItem extends PublicLiveChannel {
  readonly actionUrl?: string;
}

@Component({
  selector: 'app-live-channels-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (channels().length > 0) {
      <div class="channels-grid" role="region" aria-label="Canales oficiales de transmisión">
        @for (ch of channels(); track ch.id; let first = $first) {
          <a
            class="channel-card"
            [class.is-primary]="first"
            [href]="ch.actionUrl ?? ch.channelUrl"
            target="_blank"
            rel="noopener noreferrer"
            [attr.aria-label]="'Abrir canal oficial de ' + ch.label">
            <div class="channel-media">
              <img
                class="channel-img"
                [src]="resolveArtwork(ch.platform)"
                [alt]="'Transmisión oficial en ' + ch.label"
                [attr.fetchpriority]="first ? 'high' : 'low'"
                decoding="async" />
            </div>

            <div class="channel-content">
              <div class="channel-head">
                <div class="channel-brand">
                  @if (ch.platform === 'YouTube') {
                    <svg class="channel-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
                    </svg>
                  } @else if (ch.platform === 'Facebook') {
                    <svg class="channel-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.3l-.5 3.5h-2.8v8.4A12 12 0 0 0 24 12Z" />
                    </svg>
                  } @else if (ch.platform === 'TikTok') {
                    <svg class="channel-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.7h-3.4v13.6a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.3a6.3 6.3 0 1 0 5.4 6.3V8.7a8.2 8.2 0 0 0 4.8 1.5V6.8c-.3 0-.7 0-1-.1Z" />
                    </svg>
                  } @else {
                    <svg class="channel-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="m10 8 6 4-6 4V8Z" fill="currentColor" />
                    </svg>
                  }
                  <h2 class="channel-name">{{ ch.label }}</h2>
                </div>

                @if (extractHandle(ch.channelUrl); as handle) {
                  <span class="channel-handle font-heading">{{ handle }}</span>
                }
              </div>

              <p class="channel-desc">{{ describePlatform(ch.platform) }}</p>

              <div class="channel-footer">
                <span class="btn btn-secondary channel-cta">
                  <span>Ver en {{ ch.label }}</span>
                  <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </span>
              </div>
            </div>
          </a>
        }
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    .channels-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: var(--space-6);
      max-width: 1200px;
      width: 100%;
      margin-inline: auto;
      text-align: left;
    }

    .channel-card {
      display: flex;
      flex-direction: column;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-card);
      box-shadow: var(--shadow-sm);
      text-decoration: none;
      color: inherit;
      transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 240ms ease;
    }

    .channel-card:hover,
    .channel-card:focus-visible {
      transform: translateY(-4px);
      box-shadow: var(--shadow-md);
    }

    .channel-media {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      overflow: hidden;
      background-color: var(--surface-sidebar);
    }

    .channel-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center center;
      transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .channel-card:hover .channel-img {
      transform: scale(1.035);
    }

    .channel-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      padding: clamp(1.35rem, 2.4vw, 1.85rem);
    }

    .channel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .channel-brand {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      min-width: 0;
    }

    .channel-svg {
      width: 24px;
      height: 24px;
      color: var(--text-heading);
      flex-shrink: 0;
    }

    .channel-name {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.25rem, 1.8vw, 1.5rem);
      font-weight: 700;
      line-height: 1.15;
      letter-spacing: var(--tracking-heading);
      color: var(--text-heading);
    }

    .channel-handle {
      font-size: 0.76rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--text-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .channel-desc {
      margin: 0;
      font-size: 0.9rem;
      line-height: 1.58;
      color: var(--text-secondary);
      flex: 1;
    }

    .channel-footer {
      display: flex;
      align-items: center;
      padding-top: var(--space-2);
    }

    .channel-cta {
      width: 100%;
      justify-content: center;
      min-height: 44px;
      font-size: 0.9rem;
    }

    .channel-card:hover .btn-arrow {
      transform: translateX(3px);
    }

    .btn-arrow {
      width: 16px;
      height: 16px;
      transition: transform var(--transition-fast);
    }

    @media (max-width: 640px) {
      .channel-card {
        border-radius: var(--radius-lg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .channel-card,
      .channel-img,
      .btn-arrow {
        transition: none;
      }

      .channel-card:hover,
      .channel-card:hover .channel-img {
        transform: none;
      }
    }
  `]
})
export class LiveChannelsGridComponent {
  readonly channels = input.required<readonly LiveChannelCardItem[]>();

  protected resolveArtwork(platform: LivePlatform): string {
    switch (platform) {
      case 'YouTube':
        return '/images/live/channel-youtube.webp';
      case 'Facebook':
        return '/images/live/channel-facebook.webp';
      case 'TikTok':
        return '/images/live/channel-tiktok.webp';
      default:
        return '/images/landing/community/03-auditorio-adoracion-amplio.webp';
    }
  }

  protected extractHandle(rawUrl: string): string {
    try {
      const parsed = new URL(rawUrl);
      const firstSegment = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      const reservedPaths = new Set(['watch', 'live', 'video', 'videos', 'embed', 'share', 'shorts', 'channel', 'reel', 'p']);
      if (!firstSegment || reservedPaths.has(firstSegment.toLowerCase())) {
        return '';
      }
      return firstSegment;
    } catch {
      return '';
    }
  }

  protected describePlatform(platform: LivePlatform): string {
    switch (platform) {
      case 'YouTube':
        return 'Transmisión en directo en alta definición desde cualquier dispositivo.';
      case 'Facebook':
        return 'Acompaña el culto en vivo desde nuestra página oficial y compártelo.';
      case 'TikTok':
        return 'Conéctate desde tu teléfono a nuestras transmisiones y mensajes en directo.';
      default:
        return 'Conéctate a nuestra transmisión oficial en directo.';
    }
  }
}
