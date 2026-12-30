import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PastorProfile } from '../models/about.models';

@Component({
  selector: 'app-about-pastor',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscapeKey()'
  },
  template: `
    <div class="pastor-layout">
      <article class="pastor-split">
        <figure class="pastor-media">
          <img
            [src]="pastor().imageUrl"
            [alt]="pastor().imageAlt"
            [style.object-position]="pastor().imagePosition ?? 'center 35%'"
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

          @if (hasTestimony() && pastor().testimony?.summary) {
            <p class="pastor-bio">{{ pastor().testimony?.summary }}</p>
          }

          <blockquote class="pastor-quote">
            <p>“{{ pastor().quote }}”</p>
          </blockquote>

          <div class="pastor-actions">
            @if (hasTestimony()) {
              <button
                type="button"
                class="btn btn-primary btn-sm"
                aria-haspopup="dialog"
                [attr.aria-expanded]="testimonyOpen()"
                (click)="openTestimony()">
                {{ pastor().testimony?.triggerLabel ?? 'Leer testimonio' }}
              </button>
              <a routerLink="/sermones" class="btn btn-secondary btn-sm">Escuchar predicaciones</a>
            } @else {
              <a routerLink="/sermones" class="btn btn-primary btn-sm">Escuchar predicaciones</a>
            }
            <a routerLink="/visitanos" class="btn btn-secondary btn-sm">Planificar una visita</a>
          </div>
        </div>
      </article>
    </div>

    @if (testimonyOpen() && pastor().testimony; as testimony) {
      <div
        class="testimony-backdrop"
        role="presentation"
        (click)="closeTestimony()">
        <div
          class="testimony-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pastor-testimony-title"
          (click)="$event.stopPropagation()">
          <div class="testimony-header">
            <div class="testimony-heading-group">
              <span class="public-eyebrow">{{ testimony.eyebrow ?? 'TESTIMONIO PASTORAL' }}</span>
              <h3 id="pastor-testimony-title" class="testimony-title">{{ testimony.title }}</h3>
              <p class="testimony-author">{{ pastor().fullName }} · {{ pastor().role }}</p>
            </div>
            <button
              type="button"
              class="testimony-close"
              aria-label="Cerrar testimonio"
              (click)="closeTestimony()">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div class="testimony-body">
            @for (paragraph of testimony.paragraphs; track paragraph) {
              <p>{{ paragraph }}</p>
            }

            <blockquote class="testimony-quote">
              <p>“{{ pastor().quote }}”</p>
            </blockquote>
          </div>

          <div class="testimony-footer">
            <button type="button" class="btn btn-primary btn-sm" (click)="closeTestimony()">
              Cerrar
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
    }

    .pastor-layout {
      width: 100%;
      max-width: 1120px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      gap: clamp(2.75rem, 5vw, 4rem);
    }

    .pastor-split {
      display: grid;
      grid-template-columns: minmax(280px, 0.85fr) minmax(0, 1.15fr);
      gap: clamp(2rem, 4.5vw, 4.25rem);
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
    }

    .pastor-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      max-width: 58ch;
    }

    .pastor-name {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.75rem, 2.9vw, 2.4rem);
      font-weight: 700;
      line-height: 1.14;
      letter-spacing: var(--tracking-display);
      color: var(--text-heading);
    }

    .pastor-role {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--accent-gold-text);
    }

    .pastor-summary {
      margin: var(--space-2) 0 0;
      font-size: clamp(1rem, 1.28vw, 1.1rem);
      font-weight: 500;
      line-height: 1.65;
      color: var(--text-primary);
    }

    .pastor-bio {
      margin: 0;
      font-size: 0.95rem;
      line-height: 1.72;
      color: var(--text-secondary);
    }

    .pastor-quote {
      margin: var(--space-2) 0;
      padding: 0;
    }

    .pastor-quote p {
      margin: 0;
      font-size: clamp(1.02rem, 1.35vw, 1.16rem);
      font-style: italic;
      line-height: 1.65;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .pastor-actions {
      margin-top: var(--space-2);
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .testimony-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1200;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: clamp(1rem, 3vw, 2rem);
      background-color: rgba(4, 16, 41, 0.56);
      backdrop-filter: blur(4px);
    }

    .testimony-dialog {
      width: min(680px, 100%);
      max-height: min(86svh, 760px);
      display: flex;
      flex-direction: column;
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-md);
      overflow: hidden;
    }

    .testimony-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-4);
      padding: clamp(1.25rem, 2.5vw, 1.75rem) clamp(1.25rem, 2.5vw, 2rem);
      border-bottom: 1px solid var(--border-subtle);
    }

    .testimony-heading-group {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .testimony-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.25rem, 2.2vw, 1.6rem);
      font-weight: 700;
      line-height: 1.2;
      letter-spacing: var(--tracking-sub);
      color: var(--text-heading);
    }

    .testimony-author {
      margin: 0;
      font-size: var(--text-sm);
      color: var(--text-secondary);
    }

    .testimony-close {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border: 0;
      border-radius: var(--radius-pill);
      background: transparent;
      color: var(--text-secondary);
      cursor: pointer;
      transition: color var(--transition-fast), background-color var(--transition-fast);
    }

    .testimony-close:hover {
      color: var(--text-heading);
      background-color: var(--surface-elevated);
    }

    .testimony-close svg {
      width: 20px;
      height: 20px;
    }

    .testimony-body {
      overflow-y: auto;
      padding: clamp(1.25rem, 2.5vw, 1.75rem) clamp(1.25rem, 2.5vw, 2rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .testimony-body p {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.78;
      color: var(--text-secondary);
    }

    .testimony-quote {
      margin: var(--space-2) 0 0;
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }

    .testimony-quote p {
      font-style: italic;
      color: var(--text-heading);
    }

    .testimony-footer {
      display: flex;
      justify-content: flex-end;
      padding: var(--space-4) clamp(1.25rem, 2.5vw, 2rem);
      border-top: 1px solid var(--border-subtle);
    }

    @media (max-width: 880px) {
      .pastor-split {
        grid-template-columns: 1fr;
      }

      .pastor-media {
        aspect-ratio: 16 / 10;
        border-radius: var(--radius-lg);
      }
    }
  `]
})
export class AboutPastorComponent {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  readonly pastor = input.required<PastorProfile>();

  protected readonly testimonyOpen = signal(false);

  protected readonly hasTestimony = computed(() => {
    const testimony = this.pastor().testimony;
    return Boolean(testimony && testimony.paragraphs.length > 0);
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.setBodyScrollLocked(false));
  }

  protected openTestimony(): void {
    if (!this.hasTestimony()) {
      return;
    }
    this.testimonyOpen.set(true);
    this.setBodyScrollLocked(true);
  }

  protected closeTestimony(): void {
    if (!this.testimonyOpen()) {
      return;
    }
    this.testimonyOpen.set(false);
    this.setBodyScrollLocked(false);
  }

  protected onEscapeKey(): void {
    this.closeTestimony();
  }

  private setBodyScrollLocked(locked: boolean): void {
    if (!this.document?.body) {
      return;
    }
    this.document.body.style.overflow = locked ? 'hidden' : '';
  }
}
