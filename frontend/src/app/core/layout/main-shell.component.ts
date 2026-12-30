import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { PasskeyEnrollmentPromptComponent } from '../auth/passkey-enrollment-prompt.component';
import { WebAuthnService } from '../auth/webauthn.service';
import { PermissionService } from '../rbac/permission.service';
import { PERMISSIONS } from '../rbac/permissions.constants';
import { ThemeService } from '../services/theme.service';
import { ScrollAreaComponent } from '../../shared/components/scroll-area.component';

const PASSKEY_PROMPT_DISMISSED_PREFIX = 'cp_passkey_prompt_dismissed_';

type NavIcon = 'communications' | 'broadcasting' | 'sermons' | 'schedules' | 'events' | 'ministries' | 'donations' | 'security';

interface NavItem {
  readonly label: string;
  readonly route: string;
  readonly icon: NavIcon;
  readonly section: 'portal' | 'account';
  readonly requiredPermissions: readonly string[];
}

@Component({
  selector: 'app-main-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ScrollAreaComponent, PasskeyEnrollmentPromptComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <header class="mobile-bar">
        <a class="mobile-brand" routerLink="/" aria-label="Ir al sitio público de IBSS">
          <img
            class="mobile-logo"
            src="/images/brand/logo-blanco.webp"
            alt="Logo IBSS"
            width="28"
            height="34"
            decoding="async" />
          <span class="mobile-brand-name font-heading">IBSS · Portal</span>
        </a>

        <div class="mobile-actions">
          <button
            type="button"
            class="mobile-icon-btn"
            (click)="themeService.toggle()"
            [attr.aria-label]="themeService.theme() === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'">
            @if (themeService.theme() === 'light') {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
              </svg>
            }
          </button>

          <button
            type="button"
            class="mobile-icon-btn"
            [attr.aria-expanded]="mobileMenuOpen()"
            aria-controls="portal-sidebar"
            aria-label="Abrir menú de navegación"
            (click)="mobileMenuOpen.set(!mobileMenuOpen())">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              @if (mobileMenuOpen()) {
                <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
              } @else {
                <path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round" />
              }
            </svg>
          </button>
        </div>
      </header>

      @if (mobileMenuOpen()) {
        <div class="sidebar-backdrop" (click)="mobileMenuOpen.set(false)" aria-hidden="true"></div>
      }

      <aside
        id="portal-sidebar"
        class="sidebar"
        [class.is-open]="mobileMenuOpen()"
        aria-label="Navegación principal del portal">
        <a class="brand" routerLink="/" aria-label="Ir al sitio público de Iglesia Bautista Soberano Señor">
          <img
            class="brand-logo"
            src="/images/brand/logo-blanco.webp"
            alt="Logo oficial Iglesia Bautista Soberano Señor (IBSS)"
            width="36"
            height="42"
            decoding="async" />
          <span class="brand-copy">
            <span class="brand-title font-heading">IBSS</span>
            <span class="brand-subtitle">Portal ministerial</span>
          </span>
        </a>

        <app-scroll-area class="nav-scroll" tone="dark" size="compact">
          <nav class="nav-groups">
            @if (portalNavItems().length > 0) {
              <div class="nav-group">
                <span class="nav-group-label font-heading">Gestión</span>
                <div class="nav-list">
                  @for (item of portalNavItems(); track item.route) {
                    <a
                      class="nav-link"
                      [routerLink]="item.route"
                      routerLinkActive="active"
                      (click)="mobileMenuOpen.set(false)">
                      <span class="nav-icon" aria-hidden="true">
                        @switch (item.icon) {
                          @case ('communications') {
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
                              <rect x="3" y="4" width="7" height="7" rx="1.5" />
                              <rect x="14" y="4" width="7" height="7" rx="1.5" />
                              <rect x="3" y="14" width="7" height="7" rx="1.5" />
                              <rect x="14" y="14" width="7" height="7" rx="1.5" />
                            </svg>
                          }
                          @case ('broadcasting') {
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
                              <circle cx="12" cy="12" r="2.2" />
                              <path d="M16.24 7.76a6 6 0 0 1 0 8.48m-8.48 0a6 6 0 0 1 0-8.48m11.31-2.83a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14" stroke-linecap="round" />
                            </svg>
                          }
                          @case ('sermons') {
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
                              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                            </svg>
                          }
                          @case ('schedules') {
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
                              <circle cx="12" cy="12" r="9" />
                              <path d="M12 7v5l3 2" stroke-linecap="round" />
                            </svg>
                          }
                          @case ('events') {
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
                              <rect x="3" y="4" width="18" height="18" rx="2" />
                              <path d="M16 2v4M8 2v4M3 10h18" stroke-linecap="round" />
                            </svg>
                          }
                          @case ('ministries') {
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
                              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" stroke-linecap="round" stroke-linejoin="round" />
                              <circle cx="9" cy="7" r="4" />
                              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke-linecap="round" stroke-linejoin="round" />
                            </svg>
                          }
                          @case ('donations') {
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
                              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                            </svg>
                          }
                        }
                      </span>
                      <span>{{ item.label }}</span>
                    </a>
                  }
                </div>
              </div>
            }

            <div class="nav-group">
              <span class="nav-group-label font-heading">Cuenta</span>
              <div class="nav-list">
                @for (item of accountNavItems(); track item.route) {
                  <a
                    class="nav-link"
                    [routerLink]="item.route"
                    routerLinkActive="active"
                    (click)="mobileMenuOpen.set(false)">
                    <span class="nav-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                      </svg>
                    </span>
                    <span>{{ item.label }}</span>
                  </a>
                }

                <a class="nav-link nav-link-subtle" routerLink="/" (click)="mobileMenuOpen.set(false)">
                  <span class="nav-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">
                      <path d="M14 5h5v5M10 14 19 5M19 14v5H5V5h5" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </span>
                  <span>Ver sitio público</span>
                </a>
              </div>
            </div>
          </nav>
        </app-scroll-area>

        <div class="sidebar-footer">
          <div class="user-summary">
            <span class="user-name">{{ user()?.fullName ?? 'Invitado' }}</span>
            <span class="user-email">{{ user()?.email ?? '' }}</span>
          </div>
          <div class="footer-actions">
            <button
              type="button"
              class="btn btn-outline-light btn-sm footer-btn"
              (click)="themeService.toggle()">
              {{ themeService.theme() === 'light' ? 'Oscuro' : 'Claro' }}
            </button>
            <button
              type="button"
              class="btn btn-outline-light btn-sm footer-btn"
              (click)="authService.logout()">
              Salir
            </button>
          </div>
        </div>
      </aside>

      <main class="content">
        <div class="content-inner">
          <router-outlet />
        </div>
      </main>
    </div>

    @if (showPasskeyPrompt()) {
      <app-passkey-enrollment-prompt
        [registering]="passkeyRegistering()"
        [completed]="passkeyCompleted()"
        [errorMessage]="passkeyError()"
        (configure)="onConfigurePasskey($event)"
        (remindLater)="closePasskeyPrompt()"
        (dismissForever)="dismissPasskeyPromptForever()"
        (finished)="closePasskeyPrompt()" />
    }
  `,
  styles: [`
    .shell {
      display: grid;
      grid-template-columns: 268px minmax(0, 1fr);
      min-height: 100dvh;
      align-items: start;
      background-color: var(--surface-canvas);
    }

    .mobile-bar {
      display: none;
    }

    .sidebar-backdrop {
      display: none;
    }

    .sidebar {
      position: sticky;
      top: 0;
      height: 100dvh;
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      display: flex;
      flex-direction: column;
      padding: var(--space-5) var(--space-4);
      gap: var(--space-5);
      overflow: hidden;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-1) var(--space-2) var(--space-4);
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      color: var(--text-on-dark);
      text-decoration: none;
    }

    .brand-logo {
      height: 38px;
      width: auto;
      object-fit: contain;
      display: block;
      flex-shrink: 0;
    }

    .brand-copy {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      min-width: 0;
    }

    .brand-title {
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      line-height: 1.1;
    }

    .brand-subtitle {
      font-size: 0.72rem;
      color: var(--text-muted-on-dark);
      letter-spacing: 0.02em;
    }

    .nav-scroll {
      flex: 1;
      min-height: 0;
    }

    .nav-groups {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .nav-group {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .nav-group-label {
      padding-inline: var(--space-3);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.45);
    }

    .nav-list {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .nav-link {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      font-family: var(--font-heading);
      color: rgba(255, 255, 255, 0.78);
      text-decoration: none;
      padding: 0.58rem var(--space-3);
      border-radius: var(--radius-md);
      font-size: 0.85rem;
      font-weight: 500;
      letter-spacing: -0.01em;
      transition: background-color var(--transition-fast), color var(--transition-fast);
    }

    .nav-link:hover {
      background-color: rgba(255, 255, 255, 0.08);
      color: var(--brand-white);
    }

    .nav-link.active {
      background-color: rgba(115, 198, 240, 0.16);
      color: var(--brand-sky);
      font-weight: 600;
    }

    .nav-link-subtle {
      color: rgba(255, 255, 255, 0.6);
    }

    .nav-icon {
      display: inline-flex;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }

    .nav-icon svg {
      width: 18px;
      height: 18px;
    }

    .sidebar-footer {
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      padding: var(--space-4) var(--space-2) 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      flex-shrink: 0;
    }

    .user-summary {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      min-width: 0;
    }

    .user-name {
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--brand-white);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-email {
      font-size: 0.74rem;
      color: var(--text-muted-on-dark);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .footer-actions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-2);
    }

    .footer-btn {
      width: 100%;
    }

    .content {
      padding: clamp(1.5rem, 3vw, 2.75rem);
      width: 100%;
      min-width: 0;
    }

    .content-inner {
      width: 100%;
      max-width: 1380px;
      margin-inline: auto;
    }

    @media (max-width: 960px) {
      .shell {
        grid-template-columns: 1fr;
      }

      .mobile-bar {
        position: sticky;
        top: 0;
        z-index: 40;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.75rem var(--space-4);
        background-color: var(--surface-sidebar);
        color: var(--brand-white);
      }

      .mobile-brand {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
        color: var(--brand-white);
        text-decoration: none;
      }

      .mobile-logo {
        height: 30px;
        width: auto;
        object-fit: contain;
      }

      .mobile-brand-name {
        font-size: 0.92rem;
        font-weight: 700;
        letter-spacing: 0.02em;
      }

      .mobile-actions {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
      }

      .mobile-icon-btn {
        width: 38px;
        height: 38px;
        border-radius: var(--radius-pill);
        border: 0;
        background: rgba(255, 255, 255, 0.1);
        color: var(--brand-white);
        display: grid;
        place-items: center;
        cursor: pointer;
      }

      .mobile-icon-btn svg {
        width: 18px;
        height: 18px;
      }

      .sidebar-backdrop {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 45;
        background: rgba(4, 15, 38, 0.56);
        backdrop-filter: blur(4px);
      }

      .sidebar {
        position: fixed;
        top: 0;
        left: 0;
        bottom: 0;
        z-index: 50;
        width: min(290px, 84vw);
        transform: translateX(-100%);
        transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
      }

      .sidebar.is-open {
        transform: translateX(0);
      }

      .content {
        padding: var(--space-4);
      }
    }
  `]
})
export class MainShellComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  protected readonly authService = inject(AuthService);
  private readonly webAuthnService = inject(WebAuthnService);
  protected readonly themeService = inject(ThemeService);
  private readonly permissionService = inject(PermissionService);

  protected readonly user = this.authService.user;
  protected readonly mobileMenuOpen = signal(false);
  protected readonly showPasskeyPrompt = signal(false);
  protected readonly passkeyRegistering = signal(false);
  protected readonly passkeyCompleted = signal(false);
  protected readonly passkeyError = signal<string | null>(null);

  private readonly navItems: readonly NavItem[] = [
    {
      label: 'Comunicaciones',
      route: '/communications',
      icon: 'communications',
      section: 'portal',
      requiredPermissions: [
        PERMISSIONS.communications.projectsRead,
        PERMISSIONS.communications.tasksRead
      ]
    },
    {
      label: 'Transmisiones en Vivo',
      route: '/broadcasting',
      icon: 'broadcasting',
      section: 'portal',
      requiredPermissions: [
        PERMISSIONS.broadcasting.livesRead,
        PERMISSIONS.broadcasting.livesManage,
        PERMISSIONS.broadcasting.analyticsRead
      ]
    },
    {
      label: 'Sermones',
      route: '/sermons',
      icon: 'sermons',
      section: 'portal',
      requiredPermissions: [
        PERMISSIONS.sermons.catalogRead,
        PERMISSIONS.sermons.catalogManage
      ]
    },
    {
      label: 'Horarios',
      route: '/schedules',
      icon: 'schedules',
      section: 'portal',
      requiredPermissions: [
        PERMISSIONS.schedules.catalogRead,
        PERMISSIONS.schedules.catalogManage
      ]
    },
    {
      label: 'Actividades',
      route: '/events',
      icon: 'events',
      section: 'portal',
      requiredPermissions: [
        PERMISSIONS.events.catalogRead,
        PERMISSIONS.events.catalogManage
      ]
    },
    {
      label: 'Ministerios',
      route: '/ministries',
      icon: 'ministries',
      section: 'portal',
      requiredPermissions: [
        PERMISSIONS.ministries.catalogRead,
        PERMISSIONS.ministries.catalogManage
      ]
    },
    {
      label: 'Donaciones',
      route: '/donations',
      icon: 'donations',
      section: 'portal',
      requiredPermissions: [
        PERMISSIONS.donations.catalogRead,
        PERMISSIONS.donations.catalogManage
      ]
    },
    {
      label: 'Seguridad y acceso',
      route: '/security',
      icon: 'security',
      section: 'account',
      requiredPermissions: []
    }
  ];

  protected readonly visibleNavItems = computed(() =>
    this.navItems.filter(
      (item) => item.requiredPermissions.length === 0 || this.permissionService.hasAnyPermission(item.requiredPermissions)
    )
  );

  protected readonly portalNavItems = computed(() =>
    this.visibleNavItems().filter((item) => item.section === 'portal')
  );

  protected readonly accountNavItems = computed(() =>
    this.visibleNavItems().filter((item) => item.section === 'account')
  );

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (!this.authService.consumePasswordLoginFlag() || !this.webAuthnService.isSupported()) {
      return;
    }

    if (this.router.url.startsWith('/security')) {
      return;
    }

    const userId = this.user()?.id;
    if (!userId || localStorage.getItem(`${PASSKEY_PROMPT_DISMISSED_PREFIX}${userId}`) === '1') {
      return;
    }

    this.webAuthnService.listPasskeys().subscribe({
      next: (passkeys) => {
        if (passkeys.length === 0) {
          this.showPasskeyPrompt.set(true);
        }
      },
      error: () => {
        // Silent ignore: passkey prompt is an optional post-login enhancement
      }
    });
  }

  protected async onConfigurePasskey(deviceName: string): Promise<void> {
    this.passkeyRegistering.set(true);
    this.passkeyError.set(null);

    try {
      await this.webAuthnService.registerPasskey(deviceName);
      this.passkeyRegistering.set(false);
      this.passkeyCompleted.set(true);
    } catch (error) {
      this.passkeyRegistering.set(false);
      this.passkeyError.set(
        this.webAuthnService.extractErrorMessage(error, 'No se pudo registrar la llave de acceso en este dispositivo.')
      );
    }
  }

  protected closePasskeyPrompt(): void {
    this.showPasskeyPrompt.set(false);
    this.passkeyCompleted.set(false);
    this.passkeyError.set(null);
  }

  protected dismissPasskeyPromptForever(): void {
    const userId = this.user()?.id;
    if (userId && isPlatformBrowser(this.platformId)) {
      localStorage.setItem(`${PASSKEY_PROMPT_DISMISSED_PREFIX}${userId}`, '1');
    }
    this.closePasskeyPrompt();
  }
}
