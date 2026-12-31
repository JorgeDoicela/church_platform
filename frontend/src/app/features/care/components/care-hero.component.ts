import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-care-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="care-hero" aria-labelledby="care-hero-heading">
      <header class="hero-header">
        <p class="hero-eyebrow">FAMILIA EN CRISTO · IBSS</p>
        <h1 id="care-hero-heading" class="hero-title">
          <span>Ayuda y </span>
          <span class="hero-title-accent">Esperanza</span>
        </h1>
        <p class="hero-subtitle">
          “Cercano está Jehová a los quebrantados de corazón; y salva a los contritos de espíritu.” — Salmo 34:18
        </p>
      </header>

      <div class="hero-media" aria-hidden="true">
        <img
          class="hero-photo"
          src="/images/care/hero-ayuda.webp"
          alt="Biblia abierta sobre madera cálida bañada en luz de mañana en un espacio sereno de acompañamiento y esperanza"
          width="1600"
          height="900"
          fetchpriority="high"
          decoding="async" />
        <div class="hero-fade"></div>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }

    .care-hero {
      position: relative;
      min-height: calc(100svh - var(--public-navbar-height, 48px));
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      background-color: var(--surface-card);
      color: var(--text-primary);
      overflow: hidden;
    }

    .hero-header {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 820px;
      padding: clamp(1.5rem, 3.8vh, 3rem) var(--public-section-x) 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }

    .hero-eyebrow {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(0.84rem, 1vw, 0.94rem);
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--accent-eyebrow);
    }

    .hero-title {
      margin: 0.45rem 0 0;
      font-family: var(--font-heading);
      font-size: clamp(2.05rem, 3.9vw, 3.45rem);
      font-weight: 700;
      line-height: var(--leading-display);
      letter-spacing: -0.032em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .hero-title-accent {
      background: var(--accent-gold-gradient);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }

    .hero-subtitle {
      margin: 0.85rem 0 0;
      max-width: 56ch;
      font-family: var(--font-sans);
      font-size: clamp(0.94rem, 1.12vw, 1.06rem);
      font-style: italic;
      line-height: 1.6;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    .hero-media {
      position: absolute;
      inset: 0;
      z-index: 0;
      pointer-events: none;
    }

    .hero-photo {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 68%;
      display: block;
    }

    .hero-fade {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to bottom,
        var(--surface-card) 0%,
        var(--surface-card) 16%,
        color-mix(in srgb, var(--surface-card) 84%, transparent) 28%,
        color-mix(in srgb, var(--surface-card) 26%, transparent) 42%,
        transparent 54%
      );
    }

    @media (max-width: 1024px) {
      .care-hero {
        height: calc(100svh - var(--public-navbar-height, 48px));
        min-height: 540px;
      }

      .hero-header {
        flex: 0 0 auto;
        padding: clamp(1.75rem, 7svh, 4.5rem) var(--public-section-x) clamp(1.25rem, 4svh, 2.5rem);
        background-color: var(--surface-card);
      }

      .hero-media {
        position: relative;
        inset: auto;
        flex: 1 1 0;
        width: 100%;
        min-height: 240px;
      }

      .hero-photo {
        object-position: center 62%;
      }

      .hero-fade {
        top: -1px;
        background: linear-gradient(
          to bottom,
          var(--surface-card) 0%,
          var(--surface-card) 3%,
          color-mix(in srgb, var(--surface-card) 82%, transparent) 10%,
          color-mix(in srgb, var(--surface-card) 36%, transparent) 20%,
          transparent 32%
        );
      }
    }

    @media (max-width: 640px) {
      .hero-title {
        font-size: clamp(1.8rem, 7.4vw, 2.35rem);
      }
    }

    @media (max-width: 1024px) and (max-height: 560px) {
      .care-hero {
        height: auto;
        min-height: calc(100svh - var(--public-navbar-height, 48px));
      }

      .hero-header {
        padding-top: 1.25rem;
        padding-bottom: 1rem;
      }

      .hero-media {
        min-height: 260px;
      }
    }
  `]
})
export class CareHeroComponent {}
