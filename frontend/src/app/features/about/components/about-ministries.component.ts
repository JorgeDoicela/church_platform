import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MinistryHighlight } from '../models/about.models';

@Component({
  selector: 'app-about-ministries',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ministries-stack">
      <div class="ministries-grid">
        @for (ministry of ministries(); track ministry.id) {
          <article class="ministry-card">
            <span class="ministry-schedule">{{ ministry.scheduleHint }}</span>
            <h3 class="ministry-name">{{ ministry.name }}</h3>
            <p class="ministry-description">{{ ministry.description }}</p>
          </article>
        }
      </div>

      <section class="closing-cta" aria-labelledby="about-cta-heading">
        <span class="public-eyebrow">TE ESPERAMOS ESTE DOMINGO</span>
        <h2 id="about-cta-heading" class="closing-title">Ven y conoce a nuestra familia en Cristo</h2>
        <p class="closing-subtitle">
          Nuestras puertas están abiertas cada semana en Guamaní - Cornejo, Quito. Acompáñanos presencialmente
          o explora nuestras predicaciones.
        </p>

        <div class="closing-actions">
          <a routerLink="/visitanos" class="btn btn-primary">Planificar mi visita</a>
          <a routerLink="/sermones" class="btn btn-secondary">Explorar sermones</a>
        </div>
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .ministries-stack {
      display: flex;
      flex-direction: column;
      gap: clamp(3rem, 5.5vw, 4.5rem);
    }

    .ministries-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--space-5);
    }

    .ministry-card {
      background-color: var(--surface-card);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-sm);
      padding: clamp(1.5rem, 2.5vw, 2.25rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .ministry-schedule {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--accent-gold-text);
    }

    .ministry-name {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.12rem;
      font-weight: 700;
      line-height: 1.28;
      color: var(--text-heading);
    }

    .ministry-description {
      margin: 0;
      font-size: 0.93rem;
      line-height: 1.65;
      color: var(--text-secondary);
    }

    .closing-cta {
      background-color: var(--surface-card);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-sm);
      padding: clamp(2.5rem, 5vw, 4rem) clamp(1.5rem, 4vw, 3rem);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
    }

    .closing-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.55rem, 2.8vw, 2.25rem);
      font-weight: 700;
      line-height: 1.15;
      letter-spacing: var(--tracking-display);
      color: var(--text-heading);
      text-wrap: balance;
    }

    .closing-subtitle {
      margin: 0;
      max-width: 54ch;
      font-size: var(--text-lead);
      line-height: 1.65;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    .closing-actions {
      margin-top: var(--space-3);
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
    }

    @media (max-width: 1024px) {
      .ministries-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .ministries-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class AboutMinistriesComponent {
  readonly ministries = input.required<readonly MinistryHighlight[]>();
}
