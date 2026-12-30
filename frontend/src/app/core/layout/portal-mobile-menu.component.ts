import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PortalNavItem } from './portal-nav.models';

@Component({
  selector: 'app-portal-mobile-menu',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './portal-mobile-menu.component.scss',
  template: `
    <aside
      id="portal-mobile-panel"
      class="mobile-panel"
      [class.is-open]="open()"
      role="dialog"
      aria-modal="true"
      aria-label="Menú de navegación del portal"
      [attr.aria-hidden]="!open()"
      [attr.inert]="open() ? null : ''">
      <div class="mobile-drawer-body">
        <nav class="mobile-nav-groups" aria-label="Navegación principal del portal">
          @if (portalItems().length > 0) {
            <div class="mobile-nav-group">
              <span
                class="mobile-group-label font-heading mobile-stagger-item"
                [style.--stagger-index]="0">
                Gestión
              </span>
              <div class="mobile-nav-list">
                @for (item of portalItems(); track item.route; let idx = $index) {
                  <a
                    class="mobile-nav-item mobile-stagger-item"
                    [style.--stagger-index]="idx + 1"
                    [routerLink]="item.route"
                    routerLinkActive="is-active"
                    (click)="closeMenu.emit()">
                    {{ item.label }}
                  </a>
                }
              </div>
            </div>
          }

          <div class="mobile-nav-group">
            <span
              class="mobile-group-label font-heading mobile-stagger-item"
              [style.--stagger-index]="accountStartIndex()">
              Cuenta
            </span>
            <div class="mobile-nav-list">
              @for (item of accountItems(); track item.route; let idx = $index) {
                <a
                  class="mobile-nav-item mobile-stagger-item"
                  [style.--stagger-index]="accountStartIndex() + idx + 1"
                  [routerLink]="item.route"
                  routerLinkActive="is-active"
                  (click)="closeMenu.emit()">
                  {{ item.label }}
                </a>
              }

              <a
                class="mobile-nav-item mobile-stagger-item"
                [style.--stagger-index]="publicSiteIndex()"
                routerLink="/"
                (click)="closeMenu.emit()">
                Ver sitio público
              </a>
            </div>
          </div>
        </nav>
      </div>

      <div
        class="mobile-panel-footer mobile-stagger-item"
        [style.--stagger-index]="footerIndex()">
        <div class="mobile-user-bar">
          <span class="mobile-user-avatar" aria-hidden="true">{{ userInitials() }}</span>
          <div class="mobile-user-summary">
            <span class="mobile-user-name">{{ userName() }}</span>
            @if (userEmail()) {
              <span class="mobile-user-email">{{ userEmail() }}</span>
            }
          </div>
        </div>

        <div class="mobile-footer-actions">
          <button
            type="button"
            class="mobile-footer-btn"
            (click)="toggleTheme.emit()"
            [attr.aria-label]="theme() === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'">
            @if (theme() === 'light') {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
              </svg>
              <span>Oscuro</span>
            } @else {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
              </svg>
              <span>Claro</span>
            }
          </button>

          <button
            type="button"
            class="mobile-footer-btn is-danger"
            (click)="logout.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="M16 17l5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
            <span>Salir</span>
          </button>
        </div>
      </div>
    </aside>
  `
})
export class PortalMobileMenuComponent {
  readonly open = input(false);
  readonly portalItems = input<readonly PortalNavItem[]>([]);
  readonly accountItems = input<readonly PortalNavItem[]>([]);
  readonly userName = input('Invitado');
  readonly userEmail = input('');
  readonly userInitials = input('U');
  readonly theme = input<'light' | 'dark'>('light');

  readonly closeMenu = output<void>();
  readonly toggleTheme = output<void>();
  readonly logout = output<void>();

  protected readonly accountStartIndex = computed(() =>
    this.portalItems().length > 0 ? this.portalItems().length + 1 : 0
  );

  protected readonly publicSiteIndex = computed(
    () => this.accountStartIndex() + this.accountItems().length + 1
  );

  protected readonly footerIndex = computed(() => this.publicSiteIndex() + 1);
}
