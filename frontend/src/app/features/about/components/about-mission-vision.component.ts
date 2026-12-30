import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MissionVisionItem } from '../models/about.models';

@Component({
  selector: 'app-about-mission-vision',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mv-flow">
      @for (item of missionVision(); track item.id) {
        <article class="mv-block" [class.mv-block-vision]="item.id === 'vision'">
          <span class="mv-eyebrow">{{ item.eyebrow }}</span>
          @if (item.title) {
            <h3 class="mv-vision-statement">{{ item.title }}</h3>
          }
          @if (item.statement) {
            <p class="mv-mission-statement">{{ item.statement }}</p>
          }
          <p class="mv-refs" aria-label="Concordancia Bíblica">
            @for (ref of splitRefs(item.scriptureReference); track ref; let last = $last) {
              <span class="mv-ref">{{ ref }}</span>@if (!last) {<span class="mv-ref-sep" aria-hidden="true">&middot;</span>}
            }
          </p>
        </article>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .mv-flow {
      width: 100%;
      max-width: 820px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: clamp(3rem, 6vw, 4.75rem);
      text-align: center;
    }

    .mv-block {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
    }

    .mv-block + .mv-block {
      padding-top: clamp(2.75rem, 5.5vw, 4.25rem);
      border-top: 1px solid color-mix(in srgb, var(--border-subtle) 85%, transparent);
    }

    .mv-eyebrow {
      font-family: var(--font-heading);
      font-size: var(--text-eyebrow);
      font-weight: 700;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }

    .mv-mission-statement {
      margin: 0;
      max-width: 38ch;
      font-family: var(--font-heading);
      font-size: clamp(1.22rem, 2.05vw, 1.65rem);
      font-weight: 600;
      line-height: 1.48;
      letter-spacing: -0.02em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .mv-vision-statement {
      margin: 0;
      max-width: 24ch;
      font-family: var(--font-heading);
      font-size: clamp(1.75rem, 3.3vw, 2.75rem);
      font-weight: 700;
      line-height: 1.14;
      letter-spacing: -0.03em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .mv-refs {
      margin: var(--space-1) 0 0;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 0.35rem 0.55rem;
      font-family: var(--font-heading);
      font-size: 0.78rem;
      font-weight: 500;
      color: var(--text-secondary);
    }

    .mv-ref {
      white-space: nowrap;
    }

    .mv-ref-sep {
      color: var(--border-strong);
    }

    @media (max-width: 640px) {
      .mv-mission-statement {
        font-size: 1.12rem;
        line-height: 1.55;
      }

      .mv-vision-statement {
        font-size: 1.6rem;
      }

      .mv-refs {
        font-size: 0.74rem;
      }
    }
  `]
})
export class AboutMissionVisionComponent {
  readonly missionVision = input.required<readonly MissionVisionItem[]>();

  protected splitRefs(raw: string): readonly string[] {
    return raw
      .split('·')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
  }
}
