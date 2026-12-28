import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DoctrinalPillar } from '../models/about.models';

@Component({
  selector: 'app-about-beliefs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="beliefs-stack">
      <div class="beliefs-toolbar">
        <button type="button" class="toggle-all-btn font-heading" (click)="toggleAll()">
          {{ allExpanded() ? 'Contraer todos los artículos' : 'Expandir todos los artículos' }}
        </button>
      </div>

      <div class="beliefs-list">
        @for (item of beliefs(); track item.id; let idx = $index) {
          <article class="belief-item" [class.is-open]="isOpen(item.id)">
            <button
              type="button"
              class="belief-trigger"
              [attr.aria-expanded]="isOpen(item.id)"
              [attr.aria-controls]="'belief-panel-' + item.id"
              (click)="toggle(item.id)">
              <span class="belief-heading">
                <span class="belief-index mono">0{{ idx + 1 }}</span>
                <span>{{ item.title }}</span>
              </span>
              <span class="belief-icon" aria-hidden="true">{{ isOpen(item.id) ? '−' : '+' }}</span>
            </button>

            @if (isOpen(item.id)) {
              <div [id]="'belief-panel-' + item.id" class="belief-body" role="region">
                <p class="belief-summary">{{ item.summary }}</p>
                <div class="belief-refs" aria-label="Referencias bíblicas">
                  @for (ref of item.references; track ref) {
                    <span class="belief-ref">{{ ref }}</span>
                  }
                </div>
              </div>
            }
          </article>
        }
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .beliefs-stack {
      max-width: 860px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .beliefs-toolbar {
      display: flex;
      justify-content: flex-end;
    }

    .toggle-all-btn {
      background: none;
      border: 0;
      padding: var(--space-2) 0;
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--accent-link);
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .toggle-all-btn:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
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
      padding: 1.35rem 0;
      background: transparent;
      border: 0;
      text-align: left;
      cursor: pointer;
      color: var(--text-heading);
      font-family: var(--font-heading);
      font-size: clamp(1rem, 1.4vw, 1.14rem);
      font-weight: 700;
      transition: color var(--transition-fast);
    }

    .belief-trigger:hover {
      color: var(--accent-link);
    }

    .belief-heading {
      display: inline-flex;
      align-items: baseline;
      gap: var(--space-4);
    }

    .belief-index {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--accent-gold-text);
      min-width: 1.5rem;
    }

    .belief-icon {
      font-size: 1.35rem;
      font-weight: 400;
      line-height: 1;
      color: var(--text-secondary);
      flex-shrink: 0;
    }

    .belief-body {
      padding: 0 0 1.65rem 2.75rem;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .belief-summary {
      margin: 0;
      font-size: 0.98rem;
      line-height: 1.75;
      color: var(--text-secondary);
    }

    .belief-refs {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .belief-ref {
      font-family: var(--font-heading);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--accent-gold-text);
    }

    @media (max-width: 640px) {
      .belief-body {
        padding-left: 0;
      }
    }
  `]
})
export class AboutBeliefsComponent {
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
