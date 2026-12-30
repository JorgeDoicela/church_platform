import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PastorProfile } from '../models/about.models';

@Component({
  selector: 'app-about-pastor',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pastor-layout">
      <article class="pastor-split">
        <figure class="pastor-media">
          <img
            [src]="pastor().imageUrl"
            [alt]="pastor().imageAlt"
            width="640"
            height="540"
            loading="lazy"
            decoding="async" />
        </figure>

        <div class="pastor-content">
          <span class="public-eyebrow">{{ pastor().eyebrow }}</span>
          <h2 id="pastor-heading" class="pastor-name">{{ pastor().fullName }}</h2>
          <p class="pastor-role">{{ pastor().role }}</p>
          <p class="pastor-summary">{{ pastor().summary }}</p>

          @for (paragraph of pastor().bioParagraphs; track paragraph) {
            <p class="pastor-bio">{{ paragraph }}</p>
          }

          <blockquote class="pastor-quote">
            <p>“{{ pastor().quote }}”</p>
          </blockquote>

          <div class="pastor-actions">
            <a routerLink="/sermones" class="btn btn-primary btn-sm">Escuchar predicaciones</a>
            <a routerLink="/visitanos" class="btn btn-secondary btn-sm">Planificar una visita</a>
          </div>
        </div>
      </article>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .pastor-layout {
      width: 100%;
      max-width: 1120px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      gap: clamp(2.75rem, 5vw, 4rem);
    }

    .pastor-split {
      display: grid;
      grid-template-columns: minmax(280px, 0.85fr) minmax(0, 1.15fr);
      gap: clamp(2rem, 4.5vw, 4.25rem);
      align-items: center;
    }

    .pastor-media {
      margin: 0;
      aspect-ratio: 4 / 5;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-card);
      box-shadow: var(--shadow-md);
    }

    .pastor-media img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 35%;
    }

    .pastor-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      max-width: 58ch;
    }

    .pastor-name {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.75rem, 2.9vw, 2.4rem);
      font-weight: 700;
      line-height: 1.14;
      letter-spacing: var(--tracking-display);
      color: var(--text-heading);
    }

    .pastor-role {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--accent-gold-text);
    }

    .pastor-summary {
      margin: var(--space-2) 0 0;
      font-size: clamp(1rem, 1.28vw, 1.1rem);
      font-weight: 500;
      line-height: 1.65;
      color: var(--text-primary);
    }

    .pastor-bio {
      margin: 0;
      font-size: 0.95rem;
      line-height: 1.72;
      color: var(--text-secondary);
    }

    .pastor-quote {
      margin: var(--space-2) 0;
      padding: 0;
    }

    .pastor-quote p {
      margin: 0;
      font-size: clamp(1.02rem, 1.35vw, 1.16rem);
      font-style: italic;
      line-height: 1.65;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .pastor-actions {
      margin-top: var(--space-2);
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    @media (max-width: 880px) {
      .pastor-split {
        grid-template-columns: 1fr;
      }

      .pastor-media {
        aspect-ratio: 16 / 10;
        border-radius: var(--radius-lg);
      }
    }
  `]
})
export class AboutPastorComponent {
  readonly pastor = input.required<PastorProfile>();
}
