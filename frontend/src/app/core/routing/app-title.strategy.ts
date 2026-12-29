import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const APP_DEFAULT_TITLE = 'IBSS — Iglesia Bautista Soberano Señor';
export const APP_TITLE_SUFFIX = 'Iglesia Bautista Soberano Señor';

export function formatAppTitle(pageTitle?: string | null): string {
  const trimmed = pageTitle?.trim();
  return trimmed ? `${trimmed} — ${APP_TITLE_SUFFIX}` : APP_DEFAULT_TITLE;
}

@Injectable({ providedIn: 'root' })
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const routeTitle = this.buildTitle(snapshot);
    this.title.setTitle(formatAppTitle(routeTitle));
  }
}
