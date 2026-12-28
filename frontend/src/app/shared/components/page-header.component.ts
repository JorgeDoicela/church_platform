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
      gap: var(--space-4);
      margin-bottom: var(--space-6);
      padding-bottom: var(--space-5);
      border-bottom: 1px solid var(--border-subtle);
      flex-wrap: wrap;
    }

    .header-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.5rem, 2.4vw, 2rem);
      font-weight: 700;
      line-height: var(--leading-heading);
      letter-spacing: -0.025em;
      color: var(--text-heading);
      text-wrap: balance;
    }

    .subtitle {
      margin: var(--space-1) 0 0;
      color: var(--text-secondary);
      font-size: 0.94rem;
      line-height: 1.58;
      max-width: 66ch;
    }

    .actions {
      display: flex;
      gap: var(--space-2);
      align-items: center;
      flex-wrap: wrap;
    }
  `]
})
export class PageHeaderComponent {
  readonly eyebrow = input<string>('');
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
}
