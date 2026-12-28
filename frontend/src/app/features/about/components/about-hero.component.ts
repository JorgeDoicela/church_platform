import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AboutHeroContent } from '../models/about.models';

@Component({
  selector: 'app-about-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="about-hero" aria-labelledby="about-hero-heading">
      <img
        class="hero-bg"
        [src]="hero().imageUrl"
        [alt]="hero().imageAlt"
        width="1600"
        height="900"
        fetchpriority="high"
        decoding="async" />
      <div class="hero-scrim" aria-hidden="true"></div>

      <div class="hero-inner">
        <span class="hero-eyebrow">{{ hero().eyebrow }}</span>
        <h1 id="about-hero-heading" class="hero-title">{{ hero().title }}</h1>
        <p class="hero-subtitle">{{ hero().subtitle }}</p>

        <blockquote class="hero-verse">
          <p class="verse-text font-script">{{ hero().verseText }}</p>
          <footer class="verse-ref">{{ hero().verseReference }}</footer>
        </blockquote>

        <nav class="hero-jumps" aria-label="Secciones de Conócenos">
          <a href="#mision-vision" class="btn btn-gold btn-sm">Misión y Visión</a>
          <a href="#historia" class="btn btn-outline-light btn-sm">Historia</a>
          <a href="#pastor" class="btn btn-outline-light btn-sm">Nuestro Pastor</a>
          <a href="#que-creemos" class="btn btn-outline-light btn-sm">Qué Creemos</a>
        </nav>
      </div>
    </section>
  `,
  styles: [`
    .about-hero {
      position: relative;
      overflow: hidden;
      min-height: clamp(460px, 60vh, 620px);
      display: grid;
      place-items: center;
      background-color: var(--brand-navy);
      color: var(--brand-white);
      padding: clamp(5rem, 9vw, 7rem) var(--public-section-x) clamp(3.5rem, 6vw, 5rem);
      text-align: center;
    }

    .hero-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 36%;
    }

    .hero-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        180deg,
        rgba(4, 15, 38, 0.72) 0%,
        rgba(4, 15, 38, 0.82) 55%,
        rgba(4, 15, 38, 0.92) 100%
      );
    }

    .hero-inner {
      position: relative;
      z-index: 1;
      max-width: 840px;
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
      max-width: 58ch;
      font-size: var(--text-lead);
      font-weight: 400;
      line-height: var(--leading-body);
      color: rgba(255, 255, 255, 0.88);
      text-wrap: balance;
    }

    .hero-verse {
      margin: var(--space-2) 0 0;
      padding: 0;
      max-width: 660px;
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .verse-text {
      margin: 0;
      font-size: clamp(1.35rem, 2.3vw, 1.75rem);
      line-height: 1.4;
      color: var(--brand-gold);
    }

    .verse-ref {
      font-family: var(--font-heading);
      font-size: 0.76rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.76);
    }

    .hero-jumps {
      margin-top: var(--space-3);
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-2);
    }
  `]
})
export class AboutHeroComponent {
  readonly hero = input.required<AboutHeroContent>();
}
