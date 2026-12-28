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
          <article class="mv-card" [class.is-mission]="item.id === 'mission'">
            <span class="eyebrow mv-eyebrow">{{ item.eyebrow }}</span>
            <h3 class="mv-title">{{ item.title }}</h3>
            <p class="mv-statement">{{ item.statement }}</p>
            <span class="mv-scripture">{{ item.scriptureReference }}</span>
          </article>
        }
      </div>

      <div class="values-block">
        <div class="values-header">
          <span class="eyebrow">PILARES DE NUESTRA CONGREGACIÓN</span>
          <h3 class="values-heading">Valores que guían nuestra vida como iglesia</h3>
        </div>

        <div class="values-grid">
          @for (val of values(); track val.id) {
            <article class="card value-card">
              <h4 class="value-title">{{ val.title }}</h4>
              <p class="value-description">{{ val.description }}</p>
              <span class="value-scripture">{{ val.scriptureReference }}</span>
            </article>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .mv-layout {
      display: flex;
      flex-direction: column;
      gap: clamp(2.5rem, 4.5vw, 3.75rem);
    }

    .mv-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-5);
    }

    .mv-card {
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-md);
      padding: clamp(1.75rem, 3vw, 2.5rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .mv-card.is-mission {
      background-color: var(--surface-sidebar);
      border-color: rgba(255, 255, 255, 0.1);
      color: var(--text-on-dark);
    }

    .mv-card.is-mission .mv-eyebrow {
      color: var(--brand-sky);
    }

    .mv-card.is-mission .mv-title {
      color: var(--brand-white);
    }

    .mv-card.is-mission .mv-statement {
      color: rgba(255, 255, 255, 0.86);
    }

    .mv-card.is-mission .mv-scripture {
      color: var(--brand-gold);
    }

    .mv-title {
      margin: 0;
      font-size: clamp(1.3rem, 2.2vw, 1.65rem);
      line-height: 1.25;
      color: var(--text-primary);
    }

    .mv-statement {
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.68;
      color: var(--text-secondary);
      flex: 1;
    }

    .mv-scripture {
      padding-top: var(--space-2);
      font-family: var(--font-heading);
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--accent-primary);
    }

    .values-block {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .values-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .values-heading {
      margin: 0;
      font-size: clamp(1.25rem, 2vw, 1.55rem);
      color: var(--text-primary);
    }

    .values-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--space-4);
    }

    .value-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .value-title {
      margin: 0;
      font-size: 1.05rem;
      color: var(--text-primary);
    }

    .value-description {
      margin: 0;
      font-size: 0.9rem;
      line-height: 1.6;
      color: var(--text-secondary);
      flex: 1;
    }

    .value-scripture {
      font-family: var(--font-heading);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--accent-primary);
    }

    @media (max-width: 820px) {
      .mv-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class AboutMissionVisionComponent {
  readonly missionVision = input.required<readonly MissionVisionItem[]>();
  readonly values = input.required<readonly ChurchValueItem[]>();
}
