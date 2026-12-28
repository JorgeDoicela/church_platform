import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-donations-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="donations-hero public-section-white" aria-labelledby="donations-hero-heading">
      <div class="public-container hero-stack">
        <header class="hero-header">
          <span class="public-eyebrow">GENEROSIDAD Y MAYORDOMÍA</span>
          <h1 id="donations-hero-heading" class="hero-title">
            Apoya la obra del Señor en nuestra iglesia
          </h1>
          <p class="hero-subtitle">
            Tu generosidad sostiene la predicación fiel de la Palabra, el discipulado, la obra misionera
            y el servicio a las familias de nuestra comunidad.
          </p>

          <div class="hero-actions">
            <a href="#canales-oficiales" class="btn btn-primary">
              Ver datos de transferencia y QR
            </a>
            <a href="#destinos-ofrenda" class="btn btn-secondary">
              Conocer destinos de ofrenda
            </a>
          </div>
        </header>

        <blockquote class="hero-verse">
          <p class="verse-text">
            “Cada uno dé como propuso en su corazón: no con tristeza, ni por necesidad,
            porque Dios ama al dador alegre.”
          </p>
          <footer class="verse-ref">2 Corintios 9:7</footer>
        </blockquote>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }

    .donations-hero {
      padding: clamp(3.25rem, 6.5vw, 5.5rem) var(--public-section-x) clamp(3rem, 5.5vw, 4.75rem);
    }

    .hero-stack {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: clamp(2.25rem, 4.5vw, 3.5rem);
    }

    .hero-header {
      max-width: 820px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
    }

    .hero-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(2.1rem, 4.1vw, 3.45rem);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: -0.03em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .hero-subtitle {
      margin: var(--space-1) 0 0;
      max-width: 58ch;
      font-size: var(--text-lead);
      line-height: 1.65;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    .hero-actions {
      margin-top: var(--space-3);
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
    }

    .hero-verse {
      margin: 0;
      padding-top: clamp(1.75rem, 3vw, 2.5rem);
      border-top: 1px solid var(--border-subtle);
      max-width: 720px;
      width: 100%;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
    }

    .verse-text {
      margin: 0;
      font-size: clamp(1rem, 1.4vw, 1.18rem);
      font-style: italic;
      line-height: 1.65;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    .verse-ref {
      font-family: var(--font-heading);
      font-size: var(--text-eyebrow);
      font-weight: 600;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }
  `]
})
export class DonationsHeroComponent {}
