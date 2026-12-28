import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AboutHeroContent } from '../models/about.models';

@Component({
  selector: 'app-about-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="about-hero public-section-white" aria-labelledby="about-hero-heading">
      <div class="public-container hero-stack">
        <header class="hero-header">
          <span class="public-eyebrow">{{ hero().eyebrow }}</span>
          <h1 id="about-hero-heading" class="hero-title">{{ hero().title }}</h1>
          <p class="hero-subtitle">{{ hero().subtitle }}</p>

          <nav class="hero-anchors" aria-label="Secciones de Conócenos">
            <a href="#mision-vision">Misión y Visión</a>
            <span class="anchor-sep" aria-hidden="true">&middot;</span>
            <a href="#historia">Historia</a>
            <span class="anchor-sep" aria-hidden="true">&middot;</span>
            <a href="#pastor">Nuestro Pastor</a>
            <span class="anchor-sep" aria-hidden="true">&middot;</span>
            <a href="#que-creemos">Qué creemos</a>
            <span class="anchor-sep" aria-hidden="true">&middot;</span>
            <a href="#ministerios">Ministerios</a>
          </nav>
        </header>

        <figure class="hero-media">
          <img
            class="hero-photo"
            [src]="hero().imageUrl"
            [alt]="hero().imageAlt"
            width="1600"
            height="900"
            fetchpriority="high"
            decoding="async" />
        </figure>

        <blockquote class="hero-verse">
          <p class="verse-text">{{ hero().verseText }}</p>
          <footer class="verse-ref">{{ hero().verseReference }}</footer>
        </blockquote>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }

    .about-hero {
      padding: clamp(2.75rem, 5.5vw, 4.75rem) var(--public-section-x) clamp(3rem, 5.5vw, 4.75rem);
    }

    .hero-stack {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: clamp(2rem, 4vw, 3.25rem);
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
      font-size: clamp(2.1rem, 4.1vw, 3.5rem);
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

    .hero-anchors {
      margin-top: var(--space-2);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--space-2) var(--space-3);
    }

    .hero-anchors a {
      font-family: var(--font-heading);
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--accent-link);
      text-decoration: none;
      transition: color var(--transition-fast);
    }

    .hero-anchors a:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
    }

    .anchor-sep {
      color: var(--border-strong);
      font-size: 0.85rem;
    }

    .hero-media {
      margin: 0;
      width: 100%;
      aspect-ratio: 21 / 9;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-canvas);
      box-shadow: var(--shadow-md);
    }

    .hero-photo {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 36%;
    }

    .hero-verse {
      margin: 0;
      max-width: 720px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
    }

    .verse-text {
      margin: 0;
      font-family: var(--font-sans);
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

    @media (max-width: 768px) {
      .hero-media {
        aspect-ratio: 16 / 10;
        border-radius: var(--radius-lg);
      }

      .anchor-sep {
        display: none;
      }

      .hero-anchors {
        gap: var(--space-2) var(--space-4);
      }
    }
  `]
})
export class AboutHeroComponent {
  readonly hero = input.required<AboutHeroContent>();
}
