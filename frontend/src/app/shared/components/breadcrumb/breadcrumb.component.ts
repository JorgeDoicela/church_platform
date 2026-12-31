import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BreadcrumbItem } from './breadcrumb.models';

@Component({
  selector: 'app-breadcrumb',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items().length > 0) {
      <nav class="breadcrumb" [attr.aria-label]="ariaLabel()">
        <ol class="breadcrumb-list">
          @for (item of items(); track $index; let isFirst = $first; let isLast = $last) {
            @if (!isFirst) {
              <li class="breadcrumb-sep" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </li>
            }

            @if (!isLast && item.route) {
              <li class="breadcrumb-item">
                <a
                  class="breadcrumb-link"
                  [class.breadcrumb-back]="isFirst && item.showBackIcon !== false"
                  [routerLink]="item.route"
                  [queryParams]="item.queryParams ?? null"
                  [fragment]="item.fragment">
                  @if (isFirst && item.showBackIcon !== false) {
                    <svg
                      class="breadcrumb-back-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true">
                      <path d="M19 12H5" />
                      <path d="M12 19l-7-7 7-7" />
                    </svg>
                  }
                  <span>{{ item.label }}</span>
                </a>
              </li>
            } @else {
              <li
                class="breadcrumb-item"
                [class.breadcrumb-current]="isLast"
                [attr.aria-current]="isLast ? 'page' : null">
                <span class="breadcrumb-current-text" [title]="item.label">{{ item.label }}</span>
              </li>
            }
          }
        </ol>
      </nav>
    }
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    .breadcrumb {
      width: 100%;
    }

    .breadcrumb-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-1) var(--space-2);
      font-family: var(--font-heading);
      font-size: 1rem;
      line-height: 1.4;
    }

    .breadcrumb-item {
      display: inline-flex;
      align-items: center;
      min-width: 0;
    }

    .breadcrumb-link {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      min-height: 36px;
      padding-block: var(--space-1);
      color: var(--accent-link);
      font-weight: 600;
      text-decoration: none;
      border-radius: var(--radius-sm);
      transition: color var(--transition-fast);
    }

    .breadcrumb-link:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .breadcrumb-back-icon {
      width: 1.125rem;
      height: 1.125rem;
      flex-shrink: 0;
      transition: transform var(--transition-fast);
    }

    .breadcrumb-back:hover .breadcrumb-back-icon {
      transform: translateX(-2px);
    }

    .breadcrumb-sep {
      display: inline-flex;
      align-items: center;
      color: var(--border-strong);
      flex-shrink: 0;
    }

    .breadcrumb-sep svg {
      width: 1.05rem;
      height: 1.05rem;
    }

    .breadcrumb-current {
      flex: 1 1 auto;
      min-width: 0;
    }

    .breadcrumb-current-text {
      display: block;
      color: var(--text-secondary);
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    @media (prefers-reduced-motion: reduce) {
      .breadcrumb-back-icon {
        transition: none;
      }

      .breadcrumb-back:hover .breadcrumb-back-icon {
        transform: none;
      }
    }
  `]
})
export class BreadcrumbComponent {
  readonly items = input.required<readonly BreadcrumbItem[]>();
  readonly ariaLabel = input<string>('Ruta de navegación');
}
