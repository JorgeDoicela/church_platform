import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { PublicDonationFaq } from '../models/donations.models';

@Component({
  selector: 'app-donation-faq',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="faq-list">
      @for (item of faqs(); track item.id) {
        <div class="faq-item" [class.is-open]="openId() === item.id">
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
        </div>
      }
    </div>
  `,
  styles: [`
    .faq-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      max-width: 860px;
    }

    .faq-item {
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      overflow: hidden;
      transition: border-color var(--transition-fast);
    }

    .faq-item.is-open {
      border-color: var(--border-strong);
    }

    .faq-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: 1.15rem 1.35rem;
      background: transparent;
      border: 0;
      text-align: left;
      cursor: pointer;
      color: var(--text-primary);
      font-family: var(--font-heading);
      font-size: 1rem;
      font-weight: 600;
    }

    .faq-icon {
      font-size: 1.25rem;
      line-height: 1;
      color: var(--accent-primary);
      flex-shrink: 0;
    }

    .faq-answer {
      padding: 0 1.35rem 1.25rem;
    }

    .faq-answer p {
      margin: 0;
      font-size: 0.94rem;
      line-height: 1.65;
      color: var(--text-secondary);
      white-space: pre-line;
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
