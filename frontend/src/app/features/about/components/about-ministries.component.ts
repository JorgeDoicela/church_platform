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
          <article class="card ministry-card">
            <span class="eyebrow">{{ ministry.scheduleHint }}</span>
            <h3 class="ministry-name">{{ ministry.name }}</h3>
            <p class="ministry-description">{{ ministry.description }}</p>
          </article>
        }
      </div>

      <section class="closing-banner" aria-labelledby="about-cta-heading">
        <div class="closing-copy">
          <span class="closing-eyebrow">TE ESPERAMOS ESTE DOMINGO</span>
          <h2 id="about-cta-heading" class="closing-title">Ven y conoce a nuestra familia en Cristo</h2>
          <p class="closing-subtitle">
            Nuestras puertas están abiertas cada semana en Guamaní - Cornejo, Quito. Acompáñanos presencialmente
            o explora nuestras predicaciones y canales oficiales.
          </p>
        </div>

        <div class="closing-actions">
          <a routerLink="/visitanos" class="btn btn-gold">Planificar mi visita</a>
          <a routerLink="/sermones" class="btn btn-outline-light">Ver sermones</a>
          <a routerLink="/donaciones" class="btn btn-outline-light">Donaciones</a>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .ministries-stack {
      display: flex;
      flex-direction: column;
      gap: clamp(2.5rem, 4.5vw, 3.75rem);
    }

    .ministries-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: var(--space-4);
    }

    .ministry-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .ministry-name {
      margin: 0;
      font-size: 1.1rem;
      color: var(--text-primary);
    }

    .ministry-description {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.6;
      color: var(--text-secondary);
    }

    .closing-banner {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      border-radius: var(--radius-xl);
      padding: clamp(2rem, 4vw, 3.25rem);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-6);
      flex-wrap: wrap;
    }

    .closing-copy {
      max-width: 600px;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .closing-eyebrow {
      font-family: var(--font-heading);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--brand-sky);
    }

    .closing-title {
      margin: 0;
      font-size: clamp(1.45rem, 2.6vw, 2rem);
      color: var(--brand-white);
    }

    .closing-subtitle {
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.62;
      color: rgba(255, 255, 255, 0.84);
    }

    .closing-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }
  `]
})
export class AboutMinistriesComponent {
  readonly ministries = input.required<readonly MinistryHighlight[]>();
}
