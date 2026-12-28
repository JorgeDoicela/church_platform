import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PastorProfile } from '../models/about.models';

@Component({
  selector: 'app-about-pastor',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pastor-stack">
      <article class="pastor-card">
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
          <span class="eyebrow">{{ pastor().eyebrow }}</span>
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

      <div class="card leadership-note">
        <h3 class="leadership-title">{{ pastor().leadershipNoteTitle }}</h3>
        <p class="leadership-copy">{{ pastor().leadershipNote }}</p>
      </div>
    </div>
  `,
  styles: [`
    .pastor-stack {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .pastor-card {
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-md);
      overflow: hidden;
      display: grid;
      grid-template-columns: minmax(280px, 0.85fr) minmax(0, 1.25fr);
    }

    .pastor-media {
      margin: 0;
      min-height: 340px;
      background-color: var(--surface-elevated);
    }

    .pastor-media img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 40%;
    }

    .pastor-content {
      padding: clamp(1.75rem, 3.5vw, 2.75rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .pastor-name {
      margin: 0;
      font-size: clamp(1.5rem, 2.5vw, 2rem);
      color: var(--text-primary);
    }

    .pastor-role {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--accent-primary);
    }

    .pastor-summary {
      margin: var(--space-1) 0 0;
      font-size: 1rem;
      font-weight: 500;
      line-height: 1.65;
      color: var(--text-primary);
    }

    .pastor-bio {
      margin: 0;
      font-size: 0.94rem;
      line-height: 1.68;
      color: var(--text-secondary);
    }

    .pastor-quote {
      margin: var(--space-2) 0 0;
      padding: var(--space-4);
      border-radius: var(--radius-md);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
    }

    .pastor-quote p {
      margin: 0;
      font-size: 0.94rem;
      font-style: italic;
      line-height: 1.6;
      color: var(--text-primary);
    }

    .pastor-actions {
      margin-top: var(--space-2);
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .leadership-note {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .leadership-title {
      margin: 0;
      font-size: 1.1rem;
      color: var(--text-primary);
    }

    .leadership-copy {
      margin: 0;
      font-size: 0.94rem;
      line-height: 1.65;
      color: var(--text-secondary);
    }

    @media (max-width: 880px) {
      .pastor-card {
        grid-template-columns: 1fr;
      }

      .pastor-media {
        min-height: 260px;
        max-height: 360px;
      }
    }
  `]
})
export class AboutPastorComponent {
  readonly pastor = input.required<PastorProfile>();
}
