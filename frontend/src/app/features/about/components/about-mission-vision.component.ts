import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ChurchValueItem, MissionVisionItem } from '../models/about.models';

@Component({
  selector: 'app-about-mission-vision',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mv-layout">
      <div class="mv-grid">
        @for (item of missionVision(); track item.id) {
          <article class="mv-panel">
            <span class="public-eyebrow">{{ item.eyebrow }}</span>
            <h3 class="mv-title">{{ item.title }}</h3>
            <p class="mv-statement">{{ item.statement }}</p>
            <span class="mv-scripture">{{ item.scriptureReference }}</span>
          </article>
        }
      </div>

      <div class="values-block">
        <div class="values-header">
          <span class="public-eyebrow">PILARES DE NUESTRA CONGREGACIÓN</span>
          <h3 class="values-heading">Valores que guían nuestra vida como iglesia</h3>
        </div>

        <ol class="values-grid" aria-label="Valores de la iglesia">
          @for (val of values(); track val.id; let idx = $index) {
            <li class="value-item">
              <span class="value-index mono">0{{ idx + 1 }}</span>
              <h4 class="value-title">{{ val.title }}</h4>
              <p class="value-description">{{ val.description }}</p>
              <span class="value-scripture">{{ val.scriptureReference }}</span>
            </li>
          }
        </ol>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .mv-layout {
      display: flex;
      flex-direction: column;
      gap: clamp(3rem, 5.5vw, 4.5rem);
    }

    .mv-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-6);
    }

    .mv-panel {
      background-color: var(--surface-card);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-sm);
      padding: clamp(2rem, 3.5vw, 3rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .mv-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.35rem, 2.2vw, 1.75rem);
      font-weight: 700;
      line-height: 1.22;
      letter-spacing: var(--tracking-heading);
      color: var(--text-heading);
      text-wrap: balance;
    }

    .mv-statement {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.72;
      color: var(--text-secondary);
      flex: 1;
    }

    .mv-scripture {
      padding-top: var(--space-3);
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--accent-gold-text);
    }

    .values-block {
      display: flex;
      flex-direction: column;
      gap: clamp(1.75rem, 3vw, 2.5rem);
    }

    .values-header {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
    }

    .values-heading {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.35rem, 2.2vw, 1.8rem);
      font-weight: 700;
      letter-spacing: var(--tracking-heading);
      color: var(--text-heading);
    }

    .values-grid {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--space-6);
    }

    .value-item {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }

    .value-index {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--accent-gold-text);
    }

    .value-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.08rem;
      font-weight: 700;
      line-height: 1.3;
      color: var(--text-heading);
    }

    .value-description {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.65;
      color: var(--text-secondary);
      flex: 1;
    }

    .value-scripture {
      padding-top: var(--space-2);
      font-family: var(--font-heading);
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--accent-primary);
    }

    @media (max-width: 1080px) {
      .values-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 820px) {
      .mv-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 600px) {
      .values-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class AboutMissionVisionComponent {
  readonly missionVision = input.required<readonly MissionVisionItem[]>();
  readonly values = input.required<readonly ChurchValueItem[]>();
}
