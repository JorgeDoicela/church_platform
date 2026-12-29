import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InvolvementCardItem } from '../models/landing.models';

@Component({
  selector: 'app-involvement-cards',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="involvement-accordion" (mouseleave)="activeIndex.set(null)">
      @for (card of cards(); track card.id; let idx = $index) {
        <article
          class="involvement-card"
          [class.is-expanded]="activeIndex() === idx"
          [class.is-dimmed]="activeIndex() !== null && activeIndex() !== idx"
          (mouseenter)="activeIndex.set(idx)"
          (focusin)="activeIndex.set(idx)"
          (focusout)="onFocusOut($event)">
          <img
            class="card-bg"
            [src]="card.imageUrl"
            [alt]="card.imageAlt"
            [style.object-position]="card.imagePosition ?? 'center 25%'"
            loading="lazy"
            decoding="async" />
          <div class="card-scrim" aria-hidden="true"></div>

          <div class="card-content">
            <div class="card-bottom">
              <h3 class="card-title">{{ card.title }}</h3>

              @if (card.description) {
                <div class="card-desc-collapse">
                  <p class="card-desc">{{ card.description }}</p>
                </div>
              }

              @if (card.route) {
                <a class="btn btn-glass-dark card-cta" [routerLink]="card.route">
                  <span>{{ card.ctaLabel }}</span>
                  <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </a>
              } @else {
                <a
                  class="btn btn-glass-dark card-cta"
                  [href]="card.href"
                  [attr.target]="card.external ? '_blank' : null"
                  [attr.rel]="card.external ? 'noopener noreferrer' : null">
                  <span>{{ card.ctaLabel }}</span>
                  <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </a>
              }
            </div>
          </div>
        </article>
      }
    </div>
  `,
  styles: [`
    .involvement-accordion {
      display: flex;
      gap: var(--space-6);
      align-items: stretch;
      width: 100%;
      max-width: 1340px;
      margin-inline: auto;
    }

    .involvement-card {
      position: relative;
      flex: 1 1 0%;
      min-width: 0;
      min-height: clamp(360px, 36vw, 440px);
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-sidebar);
      box-shadow: var(--shadow-elevated);
      display: flex;
      contain: layout paint;
      transition: flex 560ms cubic-bezier(0.25, 0.8, 0.25, 1), box-shadow 320ms ease;
    }

    .involvement-card.is-expanded {
      flex: 1.35 1 0%;
    }

    .involvement-card.is-dimmed .card-scrim {
      opacity: 0.92;
    }

    .card-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transform: translateZ(0);
      pointer-events: none;
    }

    .card-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.92) 0%,
        rgba(var(--scrim-rgb), 0.48) 52%,
        rgba(var(--scrim-rgb), 0.24) 100%
      );
    }

    .card-content {
      position: relative;
      z-index: 1;
      width: 100%;
      padding: clamp(1.5rem, 3vw, 2.25rem);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: flex-start;
      color: var(--brand-white);
    }

    .card-bottom {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
      max-width: 460px;
    }

    .card-title {
      font-size: clamp(1.38rem, 2.1vw, 1.85rem);
      font-weight: 700;
      line-height: var(--leading-heading);
      letter-spacing: var(--tracking-heading);
      color: var(--brand-white);
    }

    .card-desc-collapse {
      display: grid;
      grid-template-rows: 0fr;
      opacity: 0;
      transition: grid-template-rows 440ms cubic-bezier(0.25, 0.8, 0.25, 1), opacity 320ms ease;
    }

    .involvement-card.is-expanded .card-desc-collapse {
      grid-template-rows: 1fr;
      opacity: 1;
    }

    .card-desc {
      overflow: hidden;
      margin: 0;
      font-size: var(--text-body);
      line-height: 1.58;
      color: rgba(255, 255, 255, 0.88);
    }

    .card-cta {
      margin-top: var(--space-1);
    }

    @media (max-width: 900px) {
      .involvement-accordion {
        flex-direction: column;
        gap: var(--space-4);
      }

      .involvement-card,
      .involvement-card.is-expanded {
        flex: none;
        min-height: 260px;
        border-radius: var(--radius-lg);
      }

      .card-content {
        padding: var(--space-5);
      }

      .card-bottom {
        gap: var(--space-2);
      }

      .card-title {
        font-size: 1.25rem;
      }

      .card-desc-collapse {
        grid-template-rows: 1fr;
        opacity: 1;
      }

      .card-desc {
        font-size: 0.86rem;
        line-height: 1.5;
      }
    }

    @media (max-width: 768px) {
      .involvement-card,
      .involvement-card.is-expanded {
        min-height: 220px;
      }

      .card-bottom {
        gap: var(--space-3);
      }

      .card-desc-collapse {
        display: none;
      }
    }
  `]
})
export class InvolvementCardsComponent {
  readonly cards = input.required<readonly InvolvementCardItem[]>();
  protected readonly activeIndex = signal<number | null>(null);

  protected onFocusOut(event: FocusEvent): void {
    const current = event.currentTarget as HTMLElement | null;
    const next = event.relatedTarget as Node | null;
    if (current && (!next || !current.contains(next))) {
      this.activeIndex.set(null);
    }
  }
}
