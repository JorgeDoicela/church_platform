import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-header">
      <div class="header-copy">
        @if (eyebrow()) {
          <span class="public-eyebrow">{{ eyebrow() }}</span>
        }
        <h1 class="title">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="subtitle">{{ subtitle() }}</p>
        }
      </div>
      <div class="actions">
        <ng-content />
      </div>
    </header>
  `,
  styles: [`
    .page-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-5);
      margin-bottom: var(--space-6);
      padding-bottom: var(--space-6);
      border-bottom: 1px solid var(--border-subtle);
      flex-wrap: wrap;
    }

    .header-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.75rem, 2.8vw, 2.45rem);
      font-weight: 700;
      line-height: var(--leading-heading);
      letter-spacing: var(--tracking-display);
      color: var(--text-heading);
      text-wrap: balance;
    }

    .subtitle {
      margin: 0;
      color: var(--text-secondary);
      font-size: clamp(0.95rem, 1.1vw, 1.04rem);
      line-height: var(--leading-body);
      max-width: 64ch;
    }

    .actions {
      display: flex;
      gap: var(--space-2);
      align-items: center;
      flex-wrap: wrap;
    }

    @media (max-width: 640px) {
      .page-header {
        margin-bottom: var(--space-5);
        padding-bottom: var(--space-5);
      }

      .title {
        font-size: clamp(1.5rem, 6.4vw, 1.9rem);
      }
    }
  `]
})
export class PageHeaderComponent {
  readonly eyebrow = input<string>('');
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
}
