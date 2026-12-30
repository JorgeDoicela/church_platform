import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MinistryHighlight } from '../models/about.models';

@Component({
  selector: 'app-about-ministries',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ministries-grid">
      @for (ministry of ministries(); track ministry.id) {
        <article class="ministry-item">
          @if (ministry.imageUrl) {
            <div class="ministry-poster">
              <img
                class="ministry-image"
                [src]="ministry.imageUrl"
                [alt]="ministry.imageAlt ?? ministry.name"
                [style.object-position]="ministry.imagePosition ?? 'center center'"
                loading="lazy"
                decoding="async" />
            </div>
          }

          <div class="ministry-copy">
            <span class="ministry-schedule">{{ ministry.scheduleHint }}</span>
            <h3 class="ministry-name">{{ ministry.name }}</h3>
            <p class="ministry-description">{{ ministry.description }}</p>
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .ministries-grid {
      --ministries-gap: clamp(1.5rem, 2.5vw, 2.25rem);
      width: 100%;
      max-width: 1340px;
      margin-inline: auto;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--ministries-gap);
    }

    .ministry-item {
      flex: 0 1 calc((100% - (2 * var(--ministries-gap))) / 3);
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .ministry-poster {
      position: relative;
      aspect-ratio: 16 / 10;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-sm);
      border: 1px solid color-mix(in srgb, var(--border-subtle) 65%, transparent);
      transition: box-shadow 260ms ease;
    }

    .ministry-item:hover .ministry-poster {
      box-shadow: var(--shadow-md);
    }

    .ministry-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .ministry-item:hover .ministry-image {
      transform: scale(1.035);
    }

    .ministry-copy {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      padding-inline: var(--space-1);
    }

    .ministry-schedule {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .ministry-name {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.08rem, 1.35vw, 1.26rem);
      font-weight: 700;
      line-height: 1.26;
      letter-spacing: var(--tracking-sub);
      color: var(--text-heading);
    }

    .ministry-description {
      margin: 0.1rem 0 0;
      font-size: var(--text-sm);
      line-height: 1.62;
      color: var(--text-secondary);
    }

    @media (max-width: 960px) {
      .ministry-item {
        flex: 0 1 calc((100% - var(--ministries-gap)) / 2);
      }
    }

    @media (max-width: 640px) {
      .ministries-grid {
        --ministries-gap: var(--space-6);
      }

      .ministry-item {
        flex: 1 1 100%;
        gap: var(--space-3);
      }

      .ministry-poster {
        border-radius: var(--radius-lg);
      }

      .ministry-name {
        font-size: 1.04rem;
      }

      .ministry-description {
        font-size: 0.86rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .ministry-poster,
      .ministry-image {
        transition: none;
      }

      .ministry-item:hover .ministry-image {
        transform: none;
      }
    }
  `]
})
export class AboutMinistriesComponent {
  readonly ministries = input.required<readonly MinistryHighlight[]>();
}
