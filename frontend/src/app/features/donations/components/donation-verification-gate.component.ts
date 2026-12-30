import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';

interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  theme?: 'light' | 'dark' | 'auto';
  language?: string;
  callback: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script';
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

@Component({
  selector: 'app-donation-verification-gate',
  standalone: true,
  imports: [LoaderComponent, ErrorBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="gate-block" role="region" aria-label="Verificación para mostrar canales de donación">
      @if (!siteKey()) {
        <app-error-banner
          message="La verificación de seguridad aún no está configurada en el servidor. Intenta nuevamente más tarde." />
      } @else {
        <div class="gate-widget-wrap">
          @if (scriptLoading()) {
            <app-loader mode="inline" size="sm" label="Cargando verificación..." />
          }
          <div #turnstileContainer class="turnstile-host"></div>
        </div>

        @if (widgetError()) {
          <app-error-banner [message]="widgetError()" />
        }

        @if (errorMessage()) {
          <app-error-banner [message]="errorMessage()" />
        }

        <div class="gate-actions">
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="!token() || revealing()"
            (click)="onRevealClick()">
            @if (revealing()) {
              <app-loader size="xs" tone="inherit" />
              <span>Verificando...</span>
            } @else {
              <span>Ver datos y código QR</span>
            }
          </button>

          @if (widgetError() || errorMessage()) {
            <button type="button" class="btn btn-secondary btn-sm" [disabled]="revealing()" (click)="resetWidget()">
              Reiniciar verificación
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .gate-block {
      width: 100%;
      max-width: 560px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: var(--space-4);
    }

    .gate-widget-wrap {
      min-height: 68px;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
    }

    .turnstile-host {
      display: flex;
      justify-content: center;
    }

    .gate-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--space-3);
    }
  `]
})
export class DonationVerificationGateComponent implements AfterViewInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  readonly siteKey = input<string | null>(null);
  readonly theme = input<'light' | 'dark'>('light');
  readonly revealing = input(false);
  readonly errorMessage = input<string | null>(null);
  readonly resetNonce = input(0);

  readonly verified = output<string>();

  private readonly turnstileContainer = viewChild<ElementRef<HTMLElement>>('turnstileContainer');

  protected readonly token = signal<string | null>(null);
  protected readonly scriptLoading = signal(false);
  protected readonly widgetError = signal<string | null>(null);

  private widgetId: string | null = null;
  private lastResetNonce = 0;
  private lastRenderedTheme: 'light' | 'dark' | null = null;
  private destroyed = false;

  constructor() {
    effect(() => {
      const nonce = this.resetNonce();
      if (nonce > this.lastResetNonce) {
        this.lastResetNonce = nonce;
        this.resetWidget();
      }
    });

    effect(() => {
      const currentTheme = this.theme();
      if (
        isPlatformBrowser(this.platformId) &&
        this.widgetId &&
        this.lastRenderedTheme !== null &&
        this.lastRenderedTheme !== currentTheme
      ) {
        this.token.set(null);
        this.renderWidget();
      }
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      if (isPlatformBrowser(this.platformId) && this.widgetId && window.turnstile) {
        try {
          window.turnstile.remove(this.widgetId);
        } catch {
          // Ignore teardown errors if the container is already detached.
        }
        this.widgetId = null;
      }
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.siteKey()) {
      return;
    }

    void this.initTurnstile();
  }

  protected onRevealClick(): void {
    const currentToken = this.token();
    if (!currentToken || this.revealing()) {
      return;
    }

    this.verified.emit(currentToken);
  }

  protected resetWidget(): void {
    this.token.set(null);
    this.widgetError.set(null);

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (this.widgetId && window.turnstile) {
      window.turnstile.reset(this.widgetId);
    } else if (this.siteKey()) {
      void this.initTurnstile();
    }
  }

  private async initTurnstile(): Promise<void> {
    this.scriptLoading.set(true);
    this.widgetError.set(null);

    try {
      await this.ensureTurnstileScriptLoaded();
      if (!this.destroyed) {
        this.renderWidget();
      }
    } catch {
      if (!this.destroyed) {
        this.widgetError.set('No se pudo cargar la verificación de seguridad. Verifica tu conexión e intenta nuevamente.');
      }
    } finally {
      if (!this.destroyed) {
        this.scriptLoading.set(false);
      }
    }
  }

  private renderWidget(): void {
    const container = this.turnstileContainer()?.nativeElement;
    const key = this.siteKey();
    if (!container || !key || !window.turnstile || this.destroyed) {
      return;
    }

    if (this.widgetId) {
      window.turnstile.remove(this.widgetId);
      this.widgetId = null;
    }

    const currentTheme = this.theme();
    this.lastRenderedTheme = currentTheme;
    this.widgetId = window.turnstile.render(container, {
      sitekey: key,
      action: 'donations_reveal',
      theme: currentTheme,
      language: 'es',
      callback: (issuedToken: string) => {
        this.token.set(issuedToken);
        this.widgetError.set(null);
      },
      'expired-callback': () => {
        this.token.set(null);
        this.widgetError.set('La verificación expiró. Complétala nuevamente para ver el código QR.');
      },
      'error-callback': () => {
        this.token.set(null);
        this.widgetError.set('Ocurrió un error en la verificación de seguridad. Intenta reiniciar la verificación.');
      }
    });
  }

  private ensureTurnstileScriptLoaded(): Promise<void> {
    if (window.turnstile) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      const existing = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
      if (existing) {
        if (window.turnstile) {
          resolve();
          return;
        }
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Turnstile script load failed')), { once: true });
        return;
      }

      const script = document.createElement('script');
      script.id = TURNSTILE_SCRIPT_ID;
      script.src = TURNSTILE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.addEventListener('load', () => resolve(), { once: true });
      script.addEventListener(
        'error',
        () => {
          script.remove();
          reject(new Error('Turnstile script load failed'));
        },
        { once: true }
      );
      document.head.appendChild(script);
    });
  }
}
