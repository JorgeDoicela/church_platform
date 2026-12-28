import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { PublicDonationFaq } from '../models/donations.models';

@Component({
  selector: 'app-donation-faq',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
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
            <span class="faq-icon" aria-hidden="true">{{ openId() === item.id ? '−' : '+' }}</span>
          </button>

          @if (openId() === item.id) {
            <div [id]="'faq-panel-' + item.id" class="faq-answer" role="region">
              <p>{{ item.answer }}</p>
            </div>
          }
        </article>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .faq-list {
      max-width: 860px;
      margin-inline: auto;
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
      font-size: 1.35rem;
      font-weight: 400;
      line-height: 1;
      color: var(--text-secondary);
      flex-shrink: 0;
    }

    .faq-answer {
      padding: 0 0 1.5rem;
    }

    .faq-answer p {
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.75;
      color: var(--text-secondary);
      white-space: pre-line;
      max-width: 68ch;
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
