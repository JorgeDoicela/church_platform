import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { PublicDonationFaq } from '../models/donations.models';

@Component({
  selector: 'app-donation-faq',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="faq-layout">
      <div class="faq-intro">
        <span class="public-eyebrow">TRANSPARENCIA Y CONSULTAS</span>
        <h2 id="faq-heading" class="public-heading faq-heading">Preguntas frecuentes</h2>
        <p class="faq-subtitle">
          Información clara sobre el manejo responsable de los diezmos y ofrendas en nuestra iglesia.
        </p>
      </div>

      <div class="faq-list">
        @for (item of faqs(); track item.id) {
          <article class="faq-item" [class.is-open]="openId() === item.id">
            <button
              type="button"
              class="faq-trigger"
              [attr.aria-expanded]="openId() === item.id"
              [attr.aria-controls]="'faq-panel-' + item.id"
              (click)="toggle(item.id)">
              <span class="faq-question">{{ item.question }}</span>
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
              [id]="'faq-panel-' + item.id"
              class="faq-collapse"
              role="region"
              [attr.aria-hidden]="openId() !== item.id">
              <div class="faq-answer">
                <p>{{ item.answer }}</p>
              </div>
            </div>
          </article>
        }
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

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
      line-height: 1.68;
      color: var(--text-secondary);
      max-width: 38ch;
    }

    .faq-list {
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
    }

    .faq-item {
      border-bottom: 1px solid var(--border-subtle);
    }

    .faq-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: 1.35rem 0;
      background: transparent;
      border: 0;
      text-align: left;
      cursor: pointer;
      color: var(--text-heading);
      font-family: var(--font-heading);
      font-size: clamp(1rem, 1.35vw, 1.12rem);
      font-weight: 700;
      transition: color var(--transition-fast);
    }

    .faq-trigger:hover {
      color: var(--accent-link);
    }

    .faq-icon {
      width: 18px;
      height: 18px;
      color: var(--text-secondary);
      flex-shrink: 0;
      transition: transform 220ms ease, color var(--transition-fast);
    }

    .faq-item.is-open .faq-icon {
      transform: rotate(45deg);
      color: var(--accent-primary);
    }

    .faq-collapse {
      display: grid;
      grid-template-rows: 0fr;
      opacity: 0;
      transition: grid-template-rows 240ms ease, opacity 200ms ease;
    }

    .faq-item.is-open .faq-collapse {
      grid-template-rows: 1fr;
      opacity: 1;
    }

    .faq-answer {
      overflow: hidden;
    }

    .faq-answer p {
      margin: 0;
      padding: 0 0 1.45rem;
      font-size: 0.95rem;
      line-height: 1.75;
      color: var(--text-secondary);
      white-space: pre-line;
      max-width: 64ch;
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
export class DonationFaqComponent {
  readonly faqs = input.required<readonly PublicDonationFaq[]>();

  protected readonly openId = signal<string | null>(null);

  protected toggle(id: string): void {
    this.openId.set(this.openId() === id ? null : id);
  }
}
