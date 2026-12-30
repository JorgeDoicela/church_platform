import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PublicDonationFund } from '../models/donations.models';

@Component({
  selector: 'app-donation-funds-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="funds-grid">
      @for (fund of funds(); track fund.id) {
        <article class="fund-item">
          <h3 class="fund-title">{{ fund.name }}</h3>
          <p class="fund-description">{{ fund.description }}</p>
        </article>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .funds-grid {
      width: 100%;
      max-width: 1220px;
      margin-inline: auto;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(2rem, 3.5vw, 3rem) clamp(1.75rem, 3.5vw, 3.25rem);
    }

    .fund-item {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .fund-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.06rem, 1.35vw, 1.18rem);
      font-weight: 700;
      line-height: 1.28;
      color: var(--text-heading);
    }

    .fund-description {
      margin: 0;
      font-size: 0.94rem;
      line-height: 1.66;
      color: var(--text-secondary);
    }

    @media (max-width: 1024px) {
      .funds-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .funds-grid {
        grid-template-columns: 1fr;
        gap: var(--space-5);
      }
    }
  `]
})
export class DonationFundsGridComponent {
  readonly funds = input.required<readonly PublicDonationFund[]>();
}
