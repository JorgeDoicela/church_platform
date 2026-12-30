import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { VisitFaqItem } from '../models/visit.models';

@Component({
  selector: 'app-visit-faq',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="faq-layout">
      <div class="faq-intro">
        <span class="public-eyebrow">PREGUNTAS FRECUENTES</span>
        <h2 id="visit-faq-heading" class="public-heading faq-heading">Antes de congregarte con nosotros</h2>
        <p class="faq-subtitle">
          Información práctica sobre nuestras reuniones, la predicación y la vida de la iglesia local.
        </p>
      </div>

      <div class="faq-accordion">
        @for (faq of faqs(); track faq.id) {
          <article class="faq-row" [class.is-open]="openFaqId() === faq.id">
            <button
              type="button"
              class="faq-trigger"
              [attr.aria-expanded]="openFaqId() === faq.id"
              [attr.aria-controls]="'visit-faq-panel-' + faq.id"
              (click)="toggle(faq.id)">
              <span class="faq-question font-heading">{{ faq.question }}</span>
              <svg
                class="faq-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>

            <div
              [id]="'visit-faq-panel-' + faq.id"
              class="faq-collapse"
              role="region"
              [attr.aria-hidden]="openFaqId() !== faq.id">
              <div class="faq-body">
                <p class="faq-answer">{{ faq.answer }}</p>
              </div>
            </div>
          </article>
        }
      </div>
    </div>
  `,
  styles: [`
    .faq-layout {
      width: 100%;
      max-width: 1200px;
      margin-inline: auto;
      display: grid;
      grid-template-columns: minmax(260px, 0.72fr) minmax(0, 1.28fr);
      gap: clamp(2rem, 5vw, 5rem);
      align-items: start;
    }

    .faq-intro {
      position: sticky;
      top: 96px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .faq-heading {
      margin: 0;
    }

    .faq-subtitle {
      margin: 0;
      font-size: 0.98rem;
      color: var(--text-secondary);
      line-height: 1.68;
      max-width: 38ch;
    }

    .faq-accordion {
      display: flex;
      flex-direction: column;
      border-top: 1px solid var(--border-subtle);
    }

    .faq-row {
      border-bottom: 1px solid var(--border-subtle);
    }

    .faq-trigger {
      width: 100%;
      background: transparent;
      border: 0;
      padding: 1.35rem 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      text-align: left;
      cursor: pointer;
      color: var(--text-heading);
      transition: color var(--transition-fast);
    }

    .faq-trigger:hover {
      color: var(--accent-link);
    }

    .faq-question {
      font-size: clamp(1rem, 1.35vw, 1.12rem);
      font-weight: 700;
      line-height: 1.35;
    }

    .faq-icon {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      color: var(--text-secondary);
      transition: transform 220ms ease, color var(--transition-fast);
    }

    .faq-row.is-open .faq-icon {
      transform: rotate(45deg);
      color: var(--accent-primary);
    }

    .faq-collapse {
      display: grid;
      grid-template-rows: 0fr;
      opacity: 0;
      transition: grid-template-rows 240ms ease, opacity 200ms ease;
    }

    .faq-row.is-open .faq-collapse {
      grid-template-rows: 1fr;
      opacity: 1;
    }

    .faq-body {
      overflow: hidden;
    }

    .faq-answer {
      margin: 0;
      padding: 0 0 1.45rem;
      font-size: 0.95rem;
      color: var(--text-secondary);
      line-height: 1.75;
      max-width: 62ch;
    }

    @media (max-width: 960px) {
      .faq-layout {
        grid-template-columns: 1fr;
        gap: var(--space-6);
      }

      .faq-intro {
        position: static;
      }

      .faq-subtitle {
        max-width: 58ch;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .faq-icon,
      .faq-collapse {
        transition: none;
      }
    }
  `]
})
export class VisitFaqComponent {
  readonly faqs = input.required<readonly VisitFaqItem[]>();
  protected readonly openFaqId = signal<string | null>('faq-register');

  protected toggle(id: string): void {
    this.openFaqId.update((current) => (current === id ? null : id));
  }
}
