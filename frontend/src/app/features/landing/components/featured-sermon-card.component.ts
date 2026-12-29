import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SermonItem } from '../models/landing.models';

const ALLOWED_EMBED_HOSTS = new Set<string>([
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'www.youtube.com',
  'youtube.com',
  'player.vimeo.com',
  'www.facebook.com',
  'facebook.com'
]);

@Component({
  selector: 'app-featured-sermon-card',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="featured-cinema" [class.is-playing]="playing()">
      <div class="cinema-stage">
        @if (playing() && safeAutoplayUrl(); as embedUrl) {
          <div class="cinema-player-stage">
            <iframe
              class="cinema-iframe"
              [src]="embedUrl"
              [title]="'Reproducir sermón: ' + sermon().title"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen
              referrerpolicy="strict-origin-when-cross-origin">
            </iframe>

            <div class="playing-toolbar">
              @if (sermon().slug) {
                <a class="btn btn-secondary btn-sm" [routerLink]="['/sermones', sermon().slug]">
                  <span>Ver sermón</span>
                </a>
              }
              <button type="button" class="btn btn-secondary btn-sm" (click)="playing.set(false)">
                Cerrar
              </button>
            </div>
          </div>
        } @else {
          <img
            class="cinema-bg"
            [src]="sermon().imageUrl"
            [alt]="sermon().imageAlt"
            [style.object-position]="sermon().imagePosition ?? 'center center'"
            loading="lazy"
            decoding="async" />

          @if (canPlayInline()) {
            <button
              type="button"
              class="cinema-play-btn"
              [attr.aria-label]="'Reproducir prédica: ' + sermon().title"
              (click)="playing.set(true)">
              <span class="play-ring" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                </svg>
              </span>
            </button>
          } @else {
            <a
              class="cinema-play-btn"
              [routerLink]="sermon().slug ? ['/sermones', sermon().slug] : ['/sermones']"
              [attr.aria-label]="'Ver prédica: ' + sermon().title">
              <span class="play-ring" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                </svg>
              </span>
            </a>
          }
        }
      </div>

      <footer class="cinema-bottom">
        <div class="cinema-copy">
          <h3 class="cinema-title">
            @if (sermon().slug) {
              <a class="cinema-title-link" [routerLink]="['/sermones', sermon().slug]">{{ sermon().title }}</a>
            } @else {
              {{ sermon().title }}
            }
          </h3>
          <p class="cinema-meta">
            <span>{{ sermon().preacher }}</span>
            @if (sermon().scriptureRef) {
              <span>&middot;</span>
              <span>{{ sermon().scriptureRef }}</span>
            }
            <span>&middot;</span>
            <span>{{ sermon().dateLabel }}</span>
          </p>
        </div>

        <a class="btn btn-secondary" routerLink="/sermones">
          <span>Ver todos los sermones</span>
          <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </a>
      </footer>
    </article>
  `,
  styles: [`
    .featured-cinema {
      width: 100%;
      max-width: 1120px;
      margin-inline: auto;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-card);
      box-shadow: var(--shadow-md);
    }

    .cinema-stage {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      background-color: var(--surface-canvas);
      overflow: hidden;
    }

    .cinema-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .cinema-play-btn {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: transparent;
      border: 0;
      padding: 0;
      cursor: pointer;
      text-decoration: none;
      display: inline-grid;
      place-items: center;
    }

    .cinema-play-btn::before {
      content: '';
      position: absolute;
      inset: -12px;
      border-radius: var(--radius-pill);
      background-color: rgba(255, 255, 255, 0.28);
      opacity: 0;
      transform: scale(0.84);
      pointer-events: none;
      transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1), opacity 100ms ease-out;
    }

    .play-ring {
      position: relative;
      z-index: 1;
      width: clamp(64px, 5.8vw, 78px);
      height: clamp(64px, 5.8vw, 78px);
      border-radius: var(--radius-pill);
      background-color: rgba(255, 255, 255, 0.94);
      color: var(--brand-navy);
      display: grid;
      place-items: center;
      box-shadow: var(--shadow-md);
      transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1), background-color 120ms ease-out;
    }

    .play-ring svg {
      width: 28px;
      height: 28px;
      margin-left: 3px;
    }

    .cinema-play-btn:hover::before,
    .cinema-play-btn:focus-visible::before {
      opacity: 1;
      transform: scale(1.08);
    }

    .cinema-play-btn:hover .play-ring,
    .cinema-play-btn:focus-visible .play-ring {
      transform: scale(1.08);
      background-color: var(--brand-white);
    }

    @media (prefers-reduced-motion: reduce) {
      .cinema-play-btn::before,
      .play-ring {
        transition: none;
      }
    }

    .cinema-bottom {
      padding: clamp(1.25rem, 2.5vw, 1.85rem) clamp(1.25rem, 3vw, 2.25rem);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-5);
      flex-wrap: wrap;
    }

    .cinema-copy {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      max-width: 680px;
    }

    .cinema-title {
      margin: 0;
      font-size: clamp(1.25rem, 2.1vw, 1.75rem);
      font-weight: 700;
      line-height: var(--leading-heading);
      letter-spacing: var(--tracking-heading);
      color: var(--text-heading);
    }

    .cinema-title-link {
      color: inherit;
      text-decoration: none;
    }

    .cinema-title-link:hover {
      color: var(--accent-link);
    }

    .cinema-meta {
      margin: 0;
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-size: 0.88rem;
      color: var(--text-secondary);
    }

    .cinema-player-stage {
      position: relative;
      width: 100%;
      height: 100%;
    }

    .cinema-iframe {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }

    .playing-toolbar {
      position: absolute;
      top: var(--space-4);
      right: var(--space-4);
      z-index: 2;
      display: flex;
      gap: var(--space-2);
    }

    @media (max-width: 768px) {
      .featured-cinema {
        border-radius: var(--radius-lg);
      }

      .play-ring {
        width: 54px;
        height: 54px;
      }

      .play-ring svg {
        width: 22px;
        height: 22px;
      }

      .cinema-bottom {
        align-items: flex-start;
        gap: var(--space-3);
      }

      .cinema-title {
        font-size: 1.18rem;
      }

      .cinema-meta {
        font-size: 0.8rem;
      }
    }
  `]
})
export class FeaturedSermonCardComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly sermon = input.required<SermonItem>();
  protected readonly playing = signal(false);

  protected readonly canPlayInline = computed(() => Boolean(this.buildSafeEmbedUrl(this.sermon().videoEmbedUrl)));

  protected readonly safeAutoplayUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.buildSafeEmbedUrl(this.sermon().videoEmbedUrl);
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  private buildSafeEmbedUrl(rawUrl: string | null | undefined): string | null {
    if (!rawUrl) {
      return null;
    }

    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' || !ALLOWED_EMBED_HOSTS.has(parsed.hostname.toLowerCase())) {
        return null;
      }
      parsed.searchParams.set('autoplay', '1');
      return parsed.toString();
    } catch {
      return null;
    }
  }
}
