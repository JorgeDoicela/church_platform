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
      padding: clamp(3rem, 6vw, 5rem) var(--public-section-x) clamp(2.5rem, 4.5vw, 3.75rem);
    }

    .hero-stack {
      width: 100%;
      max-width: 960px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: clamp(1.75rem, 3.5vw, 2.75rem);
    }

    .hero-header {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
    }

    .hero-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(2.05rem, 4vw, 3.35rem);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: -0.032em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .hero-subtitle {
      margin: var(--space-1) 0 0;
      max-width: 62ch;
      font-size: clamp(0.95rem, 1.15vw, 1.08rem);
      line-height: 1.65;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    .hero-verse {
      margin: 0;
      max-width: 680px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.45rem;
    }

    .verse-text {
      margin: 0;
      font-size: clamp(0.96rem, 1.25vw, 1.08rem);
      font-style: italic;
      line-height: 1.62;
      color: var(--text-primary);
      opacity: 0.86;
      text-wrap: balance;
    }

    .verse-ref {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
    }
  `]
})
export class DonationsHeroComponent {}
