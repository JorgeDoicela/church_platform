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
        <article class="fund-item">
          <div class="fund-body">
            @if (fund.scriptureReference) {
              <span class="fund-scripture">{{ fund.scriptureReference }}</span>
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
                class="copy-inline-btn font-heading"
                [class.is-copied]="copiedId() === fund.id"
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
    :host {
      display: block;
    }

    .funds-grid {
      width: 100%;
      max-width: 1200px;
      margin-inline: auto;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(2rem, 3.5vw, 3rem) clamp(1.75rem, 3.5vw, 3.25rem);
    }

    .fund-item {
      padding-top: var(--space-5);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: var(--space-4);
    }

    .fund-body {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .fund-scripture {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: var(--tracking-eyebrow);
      text-transform: uppercase;
      color: var(--accent-gold-text);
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

    .fund-footer {
      padding-top: var(--space-3);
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
      letter-spacing: 0.05em;
      color: var(--text-secondary);
    }

    .concept-value {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .copy-inline-btn {
      flex-shrink: 0;
      border: 0;
      background: transparent;
      padding: 0.3rem 0.25rem;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--accent-link);
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .copy-inline-btn:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .copy-inline-btn.is-copied {
      color: var(--accent-gold-text);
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

      .fund-item {
        padding-top: var(--space-4);
      }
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
