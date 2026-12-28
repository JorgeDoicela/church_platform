import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, inject, input, signal } from '@angular/core';
import { PublicDonationFund } from '../models/donations.models';

@Component({
  selector: 'app-donation-funds-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="funds-grid">
      @for (fund of funds(); track fund.id) {
        <article class="card fund-card">
          <div class="fund-body">
            @if (fund.scriptureReference) {
              <span class="eyebrow">{{ fund.scriptureReference }}</span>
            }
            <h3 class="fund-title">{{ fund.name }}</h3>
            <p class="fund-description">{{ fund.description }}</p>
          </div>

          @if (fund.suggestedConcept) {
            <div class="fund-footer">
              <div class="concept-meta">
                <span class="concept-label">Concepto sugerido</span>
                <span class="mono concept-value">{{ fund.suggestedConcept }}</span>
              </div>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                (click)="copyConcept(fund.id, fund.suggestedConcept)">
                {{ copiedId() === fund.id ? 'Copiado' : 'Copiar' }}
              </button>
            </div>
          }
        </article>
      }
    </div>
  `,
  styles: [`
    .funds-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: var(--space-5);
    }

    .fund-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: var(--space-4);
    }

    .fund-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .fund-title {
      margin: 0;
      font-size: 1.15rem;
      color: var(--text-primary);
    }

    .fund-description {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.6;
      color: var(--text-secondary);
    }

    .fund-footer {
      padding-top: var(--space-3);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .concept-meta {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      min-width: 0;
    }

    .concept-label {
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-secondary);
    }

    .concept-value {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-primary);
    }
  `]
})
export class DonationFundsGridComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly funds = input.required<readonly PublicDonationFund[]>();

  protected readonly copiedId = signal<string | null>(null);

  protected copyConcept(id: string, concept: string): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }
    navigator.clipboard.writeText(concept).then(() => {
      this.copiedId.set(id);
      setTimeout(() => {
        if (this.copiedId() === id) {
          this.copiedId.set(null);
        }
      }, 2200);
    });
  }
}
