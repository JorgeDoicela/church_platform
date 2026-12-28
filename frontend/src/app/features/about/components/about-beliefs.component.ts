import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DoctrinalPillar } from '../models/about.models';

@Component({
  selector: 'app-about-beliefs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="beliefs-stack">
      <div class="beliefs-toolbar">
        <button type="button" class="btn btn-secondary btn-sm" (click)="toggleAll()">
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
    .beliefs-stack {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .beliefs-toolbar {
      display: flex;
      justify-content: flex-start;
    }

    .beliefs-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      max-width: 920px;
    }

    .belief-item {
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      overflow: hidden;
      transition: border-color var(--transition-fast);
    }

    .belief-item.is-open {
      border-color: var(--border-strong);
    }

    .belief-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: 1.15rem 1.4rem;
      background: transparent;
      border: 0;
      text-align: left;
      cursor: pointer;
      color: var(--text-primary);
      font-family: var(--font-heading);
      font-size: 1.02rem;
      font-weight: 600;
    }

    .belief-heading {
      display: inline-flex;
      align-items: baseline;
      gap: var(--space-3);
    }

    .belief-index {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--accent-primary);
    }

    .belief-icon {
      font-size: 1.25rem;
      line-height: 1;
      color: var(--accent-primary);
      flex-shrink: 0;
    }

    .belief-body {
      padding: 0 1.4rem 1.35rem;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .belief-summary {
      margin: 0;
      font-size: 0.95rem;
      line-height: 1.68;
      color: var(--text-secondary);
    }

    .belief-refs {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .belief-ref {
      font-family: var(--font-heading);
      font-size: 0.76rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--accent-primary);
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
