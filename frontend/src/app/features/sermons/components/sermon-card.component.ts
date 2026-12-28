import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicSermonSummary } from '../models/sermons.models';
import {
  DEFAULT_SERMON_COVER,
  formatSermonDate,
  formatSermonDuration
} from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-card',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="sermon-item">
      <a
        class="sermon-link-wrap"
        [routerLink]="['/sermones', sermon().slug]"
        [attr.aria-label]="'Ver sermón: ' + sermon().title">
        <div class="sermon-poster">
          <img
            class="sermon-image"
            [src]="coverUrl()"
            [alt]="sermon().title"
            loading="lazy"
            decoding="async" />
          <div class="sermon-scrim" aria-hidden="true"></div>
          @if (durationLabel(); as dur) {
            <span class="sermon-duration">{{ dur }}</span>
          }
        </div>

        <div class="sermon-meta">
          <span class="sermon-kicker">{{ kickerLabel() }}</span>
          <h3 class="sermon-title">{{ sermon().title }}</h3>
          <p class="sermon-byline">
            <span>{{ sermon().speakerName }}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{{ dateLabel() }}</span>
          </p>
        </div>
      </a>
    </article>
  `,
  styles: [`
    :host {
      display: block;
    }

    .sermon-item {
      height: 100%;
    }

    .sermon-link-wrap {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      text-decoration: none;
      color: inherit;
      outline-offset: 6px;
      border-radius: var(--radius-xl);
      height: 100%;
    }

    .sermon-poster {
      position: relative;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-sm);
      border: 1px solid color-mix(in srgb, var(--border-subtle) 65%, transparent);
      transition: box-shadow 260ms ease;
    }

    .sermon-link-wrap:hover .sermon-poster,
    .sermon-link-wrap:focus-visible .sermon-poster {
      box-shadow: var(--shadow-md);
    }

    .sermon-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 25%;
      transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .sermon-link-wrap:hover .sermon-image {
      transform: scale(1.03);
    }

    .sermon-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.38) 0%,
        transparent 44%
      );
      opacity: 0.72;
      transition: opacity 260ms ease;
      pointer-events: none;
    }

    .sermon-link-wrap:hover .sermon-scrim {
      opacity: 0.45;
    }

    .sermon-duration {
      position: absolute;
      right: var(--space-3);
      bottom: var(--space-3);
      z-index: 1;
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--brand-white);
      text-shadow: 0 1px 6px rgba(var(--scrim-rgb), 0.85);
    }

    .sermon-meta {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      padding-inline: var(--space-1);
    }

    .sermon-kicker {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--accent-gold-text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sermon-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.04rem, 1.25vw, 1.2rem);
      font-weight: 700;
      line-height: 1.28;
      letter-spacing: var(--tracking-sub);
      color: var(--text-heading);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      transition: color var(--transition-fast);
    }

    .sermon-link-wrap:hover .sermon-title,
    .sermon-link-wrap:focus-visible .sermon-title {
      color: var(--accent-link);
    }

    .sermon-byline {
      margin: 0;
      display: flex;
      align-items: center;
      gap: 0.35rem;
      font-size: var(--text-sm);
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    @media (max-width: 640px) {
      .sermon-poster {
        border-radius: var(--radius-lg);
      }

      .sermon-title {
        font-size: 1rem;
      }

      .sermon-byline {
        font-size: 0.8rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .sermon-poster,
      .sermon-image,
      .sermon-scrim {
        transition: none;
      }

      .sermon-link-wrap:hover .sermon-image {
        transform: none;
      }
    }
  `]
})
export class SermonCardComponent {
  readonly sermon = input.required<PublicSermonSummary>();

  protected readonly coverUrl = computed(() => this.sermon().thumbnailUrl || DEFAULT_SERMON_COVER);
  protected readonly dateLabel = computed(() => formatSermonDate(this.sermon().preachedOn));
  protected readonly durationLabel = computed(() => formatSermonDuration(this.sermon().durationSeconds));
  protected readonly kickerLabel = computed(() => {
    const s = this.sermon();
    if (s.scriptureReference && s.seriesTitle) {
      return `${s.scriptureReference} · ${s.seriesTitle}`;
    }
    return s.scriptureReference || s.seriesTitle || 'Enseñanza bíblica';
  });
}
