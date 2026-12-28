import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-donations-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="donations-hero" aria-labelledby="donations-hero-heading">
      <div class="hero-container">
        <span class="hero-eyebrow">GENEROSIDAD Y MAYORDOMÍA</span>
        <h1 id="donations-hero-heading" class="hero-title">
          Apoya la obra del Señor en nuestra iglesia
        </h1>
        <p class="hero-subtitle">
          Tu generosidad sostiene la predicación fiel de la Palabra, el discipulado, la obra misionera
          y el servicio a las familias de nuestra comunidad.
        </p>

        <blockquote class="hero-verse">
          <p class="verse-text font-script">
            “Cada uno dé como propuso en su corazón: no con tristeza, ni por necesidad,
            porque Dios ama al dador alegre.”
          </p>
          <footer class="verse-ref">2 Corintios 9:7</footer>
        </blockquote>

        <div class="hero-actions">
          <a href="#canales-oficiales" class="btn btn-gold">
            Ver datos de transferencia y QR
          </a>
          <a href="#destinos-ofrenda" class="btn btn-outline-light">
            Conocer destinos de ofrenda
          </a>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .donations-hero {
      background: linear-gradient(155deg, var(--brand-navy) 0%, #0b2452 100%);
      color: var(--brand-white);
      padding: clamp(4.5rem, 8vw, 6.5rem) var(--public-section-x) clamp(3.5rem, 6vw, 5rem);
      text-align: center;
    }

    .hero-container {
      max-width: 820px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
    }

    .hero-eyebrow {
      font-family: var(--font-heading);
      font-size: var(--text-eyebrow);
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--brand-sky);
    }

    .hero-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: var(--text-display);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: var(--tracking-display);
      color: var(--brand-white);
      text-wrap: balance;
    }

    .hero-subtitle {
      margin: 0;
      max-width: 56ch;
      font-size: var(--text-lead);
      font-weight: 400;
      line-height: var(--leading-body);
      color: rgba(255, 255, 255, 0.86);
      text-wrap: balance;
    }

    .hero-verse {
      margin: var(--space-2) 0 0;
      padding: 0;
      max-width: 660px;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .verse-text {
      margin: 0;
      font-size: clamp(1.35rem, 2.3vw, 1.75rem);
      line-height: 1.4;
      color: var(--brand-gold);
    }

    .verse-ref {
      font-family: var(--font-heading);
      font-size: 0.78rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.72);
    }

    .hero-actions {
      margin-top: var(--space-3);
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
    }
  `]
})
export class DonationsHeroComponent {}
