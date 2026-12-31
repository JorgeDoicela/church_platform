import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { LogoutConfirmModalComponent } from './core/auth/logout-confirm-modal.component';
import { ThemeService } from './core/services/theme.service';
import { AssistantWidgetComponent } from './shared/components/assistant-widget/assistant-widget.component';
import { GlobalSearchModalComponent } from './shared/components/global-search/global-search-modal.component';

const PUBLIC_ROUTE_PREFIXES: readonly string[] = [
  '/conocenos',
  '/sermones',
  '/visitanos',
  '/envivo',
  '/ayuda',
  '/donaciones'
];

export function isPublicSiteRoute(url: string): boolean {
  const rawPath = url.split(/[?#]/)[0] || '/';
  const path = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;

  if (path === '/') {
    return true;
  }

  return PUBLIC_ROUTE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AssistantWidgetComponent, GlobalSearchModalComponent, LogoutConfirmModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <router-outlet />
    <app-logout-confirm-modal />
    @if (isPublicPage()) {
      <app-global-search-modal />
      @defer (on idle) {
        <app-assistant-widget />
      }
    }
  `
})
export class App {
  // Ensures ThemeService initializes on application bootstrap.
  private readonly _theme = inject(ThemeService);
  private readonly router = inject(Router);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  protected readonly isPublicPage = computed(() => isPublicSiteRoute(this.currentUrl()));
}
