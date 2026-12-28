import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { ThemeService } from './core/services/theme.service';
import { AssistantWidgetComponent } from './shared/components/assistant-widget/assistant-widget.component';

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
  imports: [RouterOutlet, AssistantWidgetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <router-outlet />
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
}
