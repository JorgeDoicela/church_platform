import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { ThemeService } from './core/services/theme.service';
import { AssistantWidgetComponent } from './shared/components/assistant-widget/assistant-widget.component';
import { GlobalSearchModalComponent } from './shared/components/global-search/global-search-modal.component';

function isPublicSiteRoute(url: string): boolean {
  const path = url.split(/[?#]/)[0] || '/';
  return (
    path === '/' ||
    path === '/conocenos' ||
    path.startsWith('/conocenos/') ||
    path === '/sermones' ||
    path.startsWith('/sermones/') ||
    path === '/visitanos' ||
    path.startsWith('/visitanos/') ||
    path === '/envivo' ||
    path.startsWith('/envivo/') ||
    path === '/donaciones' ||
    path.startsWith('/donaciones/')
  );
}

function isPublicAssistantRoute(url: string): boolean {
  const path = url.split(/[?#]/)[0] || '/';
  return (
    path === '/' ||
    path === '/visitanos' ||
    path.startsWith('/visitanos/') ||
    path === '/envivo' ||
    path.startsWith('/envivo/') ||
    path === '/sermones' ||
    path.startsWith('/sermones/')
  );
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AssistantWidgetComponent, GlobalSearchModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <router-outlet />
    @if (showPublicSearch()) {
      <app-global-search-modal />
    }
    @if (showPublicAssistant()) {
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

  protected readonly showPublicAssistant = computed(() => isPublicAssistantRoute(this.currentUrl()));
  protected readonly showPublicSearch = computed(() => isPublicSiteRoute(this.currentUrl()));
}
