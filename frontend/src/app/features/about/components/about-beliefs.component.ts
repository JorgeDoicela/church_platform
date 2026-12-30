import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DoctrinalPillar } from '../models/about.models';

@Component({
  selector: 'app-about-beliefs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="beliefs-layout">
      <div class="beliefs-intro">
        <span class="public-eyebrow">{{ eyebrow() }}</span>
        <h2 id="beliefs-heading" class="public-heading">{{ heading() }}</h2>
        <p class="beliefs-subtitle">{{ subtitle() }}</p>

        <div class="beliefs-toolbar">
          <button type="button" class="toggle-all-btn font-heading" (click)="toggleAll()">
            {{ allExpanded() ? 'Contraer todos los artículos' : 'Expandir todos los artículos' }}
          </button>
        </div>
      </div>

      <div class="beliefs-list">
        @for (item of beliefs(); track item.id) {
          <article class="belief-item" [class.is-open]="isOpen(item.id)">
            <button
              type="button"
              class="belief-trigger"
              [attr.aria-expanded]="isOpen(item.id)"
              [attr.aria-controls]="'belief-panel-' + item.id"
              (click)="toggle(item.id)">
              <span class="belief-heading">{{ item.title }}</span>
              <svg
                class="belief-icon"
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
              [id]="'belief-panel-' + item.id"
              class="belief-collapse"
              role="region"
              [attr.aria-hidden]="!isOpen(item.id)">
              <div class="belief-body">
                <p class="belief-summary">{{ item.summary }}</p>
                <div class="belief-refs" aria-label="Referencias bíblicas">
                  @for (ref of item.references; track ref; let last = $last) {
                    <span class="belief-ref">{{ ref }}</span>@if (!last) {<span class="belief-ref-sep" aria-hidden="true">&middot;</span>}
                  }
                </div>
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

    .beliefs-layout {
      width: 100%;
      max-width: 1200px;
      margin-inline: auto;
      display: grid;
      grid-template-columns: minmax(260px, 0.72fr) minmax(0, 1.28fr);
      gap: clamp(2rem, 5vw, 5rem);
      align-items: start;
    }

    .beliefs-intro {
      position: sticky;
      top: 96px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .beliefs-subtitle {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.68;
      color: var(--text-secondary);
      max-width: 38ch;
    }

    .beliefs-toolbar {
      margin-top: var(--space-2);
      display: flex;
    }

    .toggle-all-btn {
      background: none;
      border: 0;
      padding: var(--space-1) 0;
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--accent-link);
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .toggle-all-btn:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .beliefs-list {
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
    }

    .belief-item {
      border-bottom: 1px solid var(--border-subtle);
    }

    .belief-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: 1.4rem 0;
      background: transparent;
      border: 0;
      text-align: left;
      cursor: pointer;
      color: var(--text-heading);
      font-family: var(--font-heading);
      font-size: clamp(1.02rem, 1.4vw, 1.16rem);
      font-weight: 700;
      transition: color var(--transition-fast);
    }

    .belief-trigger:hover {
      color: var(--accent-link);
    }

    .belief-heading {
      display: block;
    }

    .belief-icon {
      width: 18px;
      height: 18px;
      color: var(--text-secondary);
      flex-shrink: 0;
      transition: transform 220ms ease, color var(--transition-fast);
    }

    .belief-item.is-open .belief-icon {
      transform: rotate(45deg);
      color: var(--accent-primary);
    }

    .belief-collapse {
      display: grid;
      grid-template-rows: 0fr;
      opacity: 0;
      transition: grid-template-rows 240ms ease, opacity 200ms ease;
    }

    .belief-item.is-open .belief-collapse {
      grid-template-rows: 1fr;
      opacity: 1;
    }

    .belief-body {
      overflow: hidden;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .belief-item.is-open .belief-body {
      padding-bottom: 1.5rem;
    }

    .belief-summary {
      margin: 0;
      font-size: 0.96rem;
      line-height: 1.75;
      color: var(--text-secondary);
    }

    .belief-refs {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
    }

    .belief-ref {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--accent-gold-text);
    }

    .belief-ref-sep {
      color: var(--border-strong);
      font-size: 0.85rem;
    }

    @media (max-width: 960px) {
      .beliefs-layout {
        grid-template-columns: 1fr;
        gap: var(--space-6);
      }

      .beliefs-intro {
        position: static;
      }

      .beliefs-subtitle {
        max-width: 58ch;
      }
    }

    @media (max-width: 640px) {
      .belief-body {
        padding-left: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .belief-icon,
      .belief-collapse {
        transition: none;
      }
    }
  `]
})
export class AboutBeliefsComponent {
  readonly eyebrow = input<string>('DECLARACIÓN DE FE');
  readonly heading = input<string>('Qué creemos');
  readonly subtitle = input<string>(
    'Nuestras convicciones doctrinales fundamentales arraigadas en las Sagradas Escrituras y la fe bautista histórica.'
  );
  readonly beliefs = input.required<readonly DoctrinalPillar[]>();

  protected readonly openIds = signal<ReadonlySet<string>>(new Set(['belief-scripture']));

  protected readonly allExpanded = computed(() => {
    const items = this.beliefs();
    const open = this.openIds();
    return items.length > 0 && items.every((item) => open.has(item.id));
  });

  protected isOpen(id: string): boolean {
    return this.openIds().has(id);
  }

  protected toggle(id: string): void {
    const next = new Set(this.openIds());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.openIds.set(next);
  }

  protected toggleAll(): void {
    if (this.allExpanded()) {
      this.openIds.set(new Set());
      return;
    }
    this.openIds.set(new Set(this.beliefs().map((item) => item.id)));
  }
}
