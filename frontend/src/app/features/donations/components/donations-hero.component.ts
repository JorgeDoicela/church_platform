import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-donations-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hero-stack">
      <header class="hero-header">
        <span class="public-eyebrow">GENEROSIDAD Y MAYORDOMÍA</span>
        <h1 id="donations-hero-heading" class="hero-title">
          Apoya la obra del Señor en nuestra iglesia
        </h1>
      </header>

      <blockquote class="hero-verse">
        <p class="verse-text">
          “Que cada uno dé como propuso en su corazón, no de mala gana ni por obligación,
          porque Dios ama al que da con alegría.”
        </p>
        <footer class="verse-ref">2 Corintios 9:7</footer>
      </blockquote>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .hero-stack {
      width: 100%;
      max-width: 840px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
    }

    .hero-header {
      width: 100%;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
    }

    .hero-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.9rem, 3.2vw, 2.95rem);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: -0.032em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .hero-verse {
      margin: 0;
      width: 100%;
      max-width: 620px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.4rem;
    }

    .verse-text {
      margin: 0;
      font-size: clamp(0.95rem, 1.08vw, 1.05rem);
      font-style: italic;
      line-height: 1.6;
      color: var(--text-secondary);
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

    @media (max-width: 640px) {
      .hero-title {
        font-size: clamp(1.75rem, 7.2vw, 2.25rem);
      }
    }
  `]
})
export class DonationsHeroComponent {}
