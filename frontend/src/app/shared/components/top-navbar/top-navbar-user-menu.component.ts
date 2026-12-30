import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TopNavbarIconComponent } from './top-navbar.icons';
import { NavbarUser, NavbarUserMenuItem } from './top-navbar.models';

@Component({
  selector: 'app-top-navbar-user-menu',
  standalone: true,
  imports: [RouterLink, TopNavbarIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      position: relative;
      display: inline-flex;
      align-items: center;
    }

    .user-trigger {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      border-radius: var(--radius-pill);
      border: 0;
      background: transparent;
      color: var(--nb-fg);
      cursor: pointer;
      transition: transform var(--transition-fast);
    }

    .user-trigger:active {
      transform: scale(0.95);
    }

    .user-avatar {
      width: 28px;
      height: 28px;
      border-radius: var(--radius-pill);
      background: var(--accent-primary);
      color: var(--accent-on-primary);
      font: 700 0.68rem/1 var(--font-heading);
      letter-spacing: 0.02em;
      display: grid;
      place-items: center;
      overflow: hidden;
      flex-shrink: 0;
      transition: background-color var(--transition-fast), opacity var(--transition-fast);
    }

    .user-trigger:hover .user-avatar,
    .user-trigger.is-open .user-avatar {
      background: var(--accent-primary-hover);
    }

    .user-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .user-dropdown {
      position: absolute;
      top: calc(100% + 14px);
      right: 0;
      width: min(268px, calc(100vw - 2rem));
      border-radius: var(--radius-md);
      background: color-mix(in srgb, var(--surface-card) 96%, transparent);
      backdrop-filter: saturate(180%) blur(16px);
      -webkit-backdrop-filter: saturate(180%) blur(16px);
      border: 1px solid var(--border-subtle);
      box-shadow:
        0 14px 36px rgba(var(--scrim-rgb), 0.12),
        0 2px 8px rgba(var(--scrim-rgb), 0.06);
      z-index: 70;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform-origin: top right;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transform: translate3d(0, -6px, 0) scale(0.97);
      transition:
        opacity 150ms ease,
        transform 200ms cubic-bezier(0.22, 1, 0.36, 1),
        visibility 0s linear 200ms;
    }

    .user-dropdown.is-open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translate3d(0, 0, 0) scale(1);
      transition:
        opacity 160ms ease,
        transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
        visibility 0s linear 0s;
    }

    .user-summary {
      padding: 0.85rem 1rem;
      border-bottom: 1px solid var(--border-subtle);
      background: color-mix(in srgb, var(--surface-canvas) 55%, var(--surface-card));
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .user-summary-name {
      font: 700 0.84rem/1.3 var(--font-heading);
      letter-spacing: -0.01em;
      color: var(--text-heading);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .user-summary-sub {
      font: 400 0.74rem/1.35 var(--font-sans);
      color: var(--text-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .menu-list {
      padding: 0.4rem;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .user-divider {
      height: 1px;
      background: var(--border-subtle);
      margin: 0.35rem -0.4rem;
    }

    .menu-item {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      width: 100%;
      padding: 0.55rem 0.65rem;
      border-radius: 10px;
      border: 0;
      background: transparent;
      color: var(--text-primary);
      text-decoration: none;
      text-align: left;
      cursor: pointer;
      font: 500 0.82rem/1.25 var(--font-heading);
      letter-spacing: -0.01em;
      transition: background-color var(--transition-fast), color var(--transition-fast);
    }

    .menu-item:hover:not(:disabled),
    .menu-item:focus-visible:not(:disabled) {
      background: var(--surface-canvas);
      color: var(--accent-primary);
      outline: none;
    }

    .menu-item.is-danger {
      color: var(--status-danger-text);
    }

    .menu-item.is-danger:hover:not(:disabled),
    .menu-item.is-danger:focus-visible:not(:disabled) {
      background: var(--status-danger-bg);
      color: var(--status-danger-text);
    }

    .menu-item:disabled {
      opacity: 0.45;
      pointer-events: none;
    }

    .menu-item-icon {
      font-size: 0.95rem;
      color: var(--text-secondary);
      transition: color var(--transition-fast);
    }

    .menu-item:hover:not(:disabled) .menu-item-icon,
    .menu-item:focus-visible:not(:disabled) .menu-item-icon {
      color: var(--accent-primary);
    }

    .menu-item.is-danger .menu-item-icon {
      color: inherit;
    }

    .menu-item-copy {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      min-width: 0;
    }

    .menu-item-label {
      font-weight: 600;
      line-height: 1.25;
    }

    .menu-item-desc {
      font-family: var(--font-sans);
      font-size: 0.72rem;
      font-weight: 400;
      line-height: 1.3;
      color: var(--text-secondary);
    }

    @media (prefers-reduced-motion: reduce) {
      .user-trigger,
      .user-dropdown {
        transition: none;
      }
    }
  `],
  template: `
    <button
      type="button"
      class="user-trigger"
      [class.is-open]="open()"
      [attr.aria-expanded]="open()"
      aria-haspopup="menu"
      aria-controls="top-navbar-user-menu"
      [attr.aria-label]="'Menú de usuario de ' + user().name"
      (click)="toggle.emit()">
      <span class="user-avatar" aria-hidden="true">
        @if (user().avatarUrl; as avatar) {
          <img [src]="avatar" [alt]="user().name" width="28" height="28" decoding="async" />
        } @else {
          {{ computedInitials() }}
        }
      </span>
    </button>

    <div
      id="top-navbar-user-menu"
      class="user-dropdown"
      [class.is-open]="open()"
      role="menu"
      [attr.aria-hidden]="!open()"
      [attr.inert]="open() ? null : ''">
      <div class="user-summary">
        <span class="user-summary-name">{{ user().name }}</span>
        @if (user().subtitle) {
          <span class="user-summary-sub">{{ user().subtitle }}</span>
        }
      </div>

      <div class="menu-list">
        @for (item of items(); track item.id) {
          @if (item.dividerBefore) {
            <div class="user-divider" role="separator"></div>
          }

          @if (item.kind === 'route' && item.route) {
            <a
              class="menu-item"
              [class.is-danger]="item.danger"
              [routerLink]="item.route"
              role="menuitem"
              (click)="onSelect(item)">
              @if (item.icon) {
                <app-top-navbar-icon class="menu-item-icon" [name]="item.icon" />
              }
              <span class="menu-item-copy">
                <span class="menu-item-label">{{ item.label }}</span>
                @if (item.description) {
                  <span class="menu-item-desc">{{ item.description }}</span>
                }
              </span>
            </a>
          } @else {
            <button
              type="button"
              class="menu-item"
              [class.is-danger]="item.danger"
              [disabled]="item.disabled ?? false"
              role="menuitem"
              (click)="onSelect(item)">
              @if (item.icon) {
                <app-top-navbar-icon class="menu-item-icon" [name]="item.icon" />
              }
              <span class="menu-item-copy">
                <span class="menu-item-label">{{ item.label }}</span>
                @if (item.description) {
                  <span class="menu-item-desc">{{ item.description }}</span>
                }
              </span>
            </button>
          }
        }
      </div>
    </div>
  `
})
export class TopNavbarUserMenuComponent {
  readonly user = input.required<NavbarUser>();
  readonly items = input<readonly NavbarUserMenuItem[]>([]);
  readonly open = input(false);

  readonly toggle = output<void>();
  readonly itemSelected = output<NavbarUserMenuItem>();

  protected readonly computedInitials = computed(() => {
    const explicit = this.user().initials?.trim();
    if (explicit) {
      return explicit.slice(0, 2).toUpperCase();
    }
    const parts = this.user().name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return 'U';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  });

  protected onSelect(item: NavbarUserMenuItem): void {
    if (item.disabled) {
      return;
    }
    this.itemSelected.emit(item);
  }
}
