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

      <aside class="leadership-note">
        <span class="public-eyebrow">MODELO DE SERVICIO</span>
        <h3 class="leadership-title">{{ pastor().leadershipNoteTitle }}</h3>
        <p class="leadership-copy">{{ pastor().leadershipNote }}</p>
      </aside>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .pastor-layout {
      display: flex;
      flex-direction: column;
      gap: clamp(2.5rem, 4.5vw, 3.75rem);
    }

    .pastor-split {
      display: grid;
      grid-template-columns: minmax(280px, 0.85fr) minmax(0, 1.15fr);
      gap: clamp(2rem, 4.5vw, 4rem);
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
      max-width: 60ch;
    }

    .pastor-name {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.7rem, 2.8vw, 2.35rem);
      font-weight: 700;
      line-height: 1.15;
      letter-spacing: var(--tracking-display);
      color: var(--text-heading);
    }

    .pastor-role {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--accent-primary);
    }

    .pastor-summary {
      margin: var(--space-2) 0 0;
      font-size: clamp(1rem, 1.3vw, 1.1rem);
      font-weight: 500;
      line-height: 1.65;
      color: var(--text-primary);
    }

    .pastor-bio {
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.72;
      color: var(--text-secondary);
    }

    .pastor-quote {
      margin: var(--space-3) 0 0;
      padding: var(--space-5);
      border-radius: var(--radius-xl);
      background-color: var(--surface-card);
      box-shadow: var(--shadow-sm);
    }

    .pastor-quote p {
      margin: 0;
      font-size: 0.98rem;
      font-style: italic;
      line-height: 1.65;
      color: var(--text-primary);
    }

    .pastor-actions {
      margin-top: var(--space-3);
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .leadership-note {
      max-width: 820px;
      margin-inline: auto;
      text-align: center;
      padding-top: clamp(2rem, 3.5vw, 3rem);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
    }

    .leadership-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.15rem, 1.8vw, 1.4rem);
      font-weight: 700;
      color: var(--text-heading);
    }

    .leadership-copy {
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.72;
      color: var(--text-secondary);
      text-wrap: balance;
    }

    @media (max-width: 880px) {
      .pastor-split {
        grid-template-columns: 1fr;
      }

      .pastor-media {
        aspect-ratio: 16 / 10;
      }
    }
  `]
})
export class AboutPastorComponent {
  readonly pastor = input.required<PastorProfile>();
}
