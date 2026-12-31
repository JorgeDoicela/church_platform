import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { PasskeyEnrollmentPromptComponent } from '../auth/passkey-enrollment-prompt.component';
import { WebAuthnService } from '../auth/webauthn.service';
import { PermissionService } from '../rbac/permission.service';
import { PERMISSIONS } from '../rbac/permissions.constants';
import { ThemeService } from '../services/theme.service';
import { ScrollAreaComponent } from '../../shared/components/scroll-area.component';
import { PortalMobileMenuComponent } from './portal-mobile-menu.component';
import { PortalNavItem } from './portal-nav.models';

const PASSKEY_PROMPT_DISMISSED_PREFIX = 'cp_passkey_prompt_dismissed_';
const MOBILE_MEDIA_QUERY = '(max-width: 960px)';

@Component({
  selector: 'app-main-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ScrollAreaComponent,
    PasskeyEnrollmentPromptComponent,
    PortalMobileMenuComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './main-shell.component.html',
  styleUrl: './main-shell.component.scss',
  host: {
    '(document:keydown.escape)': 'closeMobileMenu()'
  }
})
export class MainShellComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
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

  protected readonly logoSrc = computed(() =>
    this.themeService.theme() === 'dark'
      ? '/images/brand/logo-blanco.webp'
      : '/images/brand/logo.webp'
  );

  protected readonly userInitials = computed(() => {
    const name = this.user()?.fullName?.trim() ?? '';
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return 'U';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  });

  private readonly navItems: readonly PortalNavItem[] = [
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
      label: 'Cuidado Pastoral',
      route: '/pastoral-care',
      icon: 'pastoral',
      section: 'portal',
      requiredPermissions: [
        PERMISSIONS.pastoral.guidesRead,
        PERMISSIONS.pastoral.guidesManage,
        PERMISSIONS.pastoral.requestsRead,
        PERMISSIONS.pastoral.requestsManage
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

  constructor() {
    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      const sub = this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe(() => this.closeMobileMenu());
      onCleanup(() => sub.unsubscribe());
    });

    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      if (!this.mobileMenuOpen()) {
        return;
      }
      const body = this.document.body;
      const previousOverflow = body.style.overflow;
      body.style.overflow = 'hidden';
      onCleanup(() => {
        body.style.overflow = previousOverflow;
      });
    });

    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId) || typeof window.matchMedia !== 'function') {
        return;
      }
      const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
      const onChange = (event: MediaQueryListEvent): void => {
        if (!event.matches) {
          this.closeMobileMenu();
        }
      };
      mediaQuery.addEventListener('change', onChange);
      onCleanup(() => mediaQuery.removeEventListener('change', onChange));
    });
  }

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

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    if (this.mobileMenuOpen()) {
      this.mobileMenuOpen.set(false);
    }
  }

  protected onMobileLogout(): void {
    this.closeMobileMenu();
    this.authService.requestLogoutConfirmation();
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
