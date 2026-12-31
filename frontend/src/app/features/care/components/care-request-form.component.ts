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
  signal,
  viewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  CARE_REQUEST_TYPE_OPTIONS,
  CareRequestType,
  ContactPreference
} from '../models/care.models';
import { PublicCareApiService } from '../services/public-care-api.service';

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script';
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

@Component({
  selector: 'app-care-request-form',
  standalone: true,
  imports: [FormsModule, LoaderComponent, ErrorBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="care-form-surface">
      @if (submittedMessage()) {
        <div class="care-confirmation" role="status" aria-live="polite">
          <span class="public-eyebrow">SOLICITUD RECIBIDA</span>
          <h3 class="confirmation-title">Estamos contigo</h3>
          <p class="confirmation-text">{{ submittedMessage() }}</p>
          <div>
            <button type="button" class="btn btn-secondary" (click)="resetForm()">
              Enviar otra solicitud
            </button>
          </div>
        </div>
      } @else {
        <form class="form-stack" (ngSubmit)="onSubmit()" novalidate>
          <div class="field">
            <label for="care-type">Motivo de tu mensaje</label>
            <select
              id="care-type"
              name="requestType"
              class="input"
              [ngModel]="requestType()"
              (ngModelChange)="requestType.set($event)">
              @for (opt of requestTypeOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </div>

          <div class="checkbox-row">
            <input
              id="care-anonymous"
              type="checkbox"
              [checked]="isAnonymous()"
              (change)="onAnonymousToggle($any($event.target).checked)" />
            <label for="care-anonymous">Prefiero enviar esta solicitud de forma anónima</label>
          </div>

          @if (!isAnonymous()) {
            <div class="grid-2">
              <div class="field">
                <label for="care-name">Tu nombre</label>
                <input
                  id="care-name"
                  name="requesterName"
                  type="text"
                  class="input"
                  maxlength="120"
                  placeholder="Ej. María o Juan"
                  [ngModel]="requesterName()"
                  (ngModelChange)="requesterName.set($event)" />
              </div>

              <div class="field">
                <label for="care-contact-method">¿Cómo prefieres que te contactemos?</label>
                <select
                  id="care-contact-method"
                  name="preferredContactMethod"
                  class="input"
                  [ngModel]="preferredContactMethod()"
                  (ngModelChange)="preferredContactMethod.set($event)">
                  <option value="None">Solo deseo que oren por mí (sin contacto)</option>
                  <option value="Email">Correo electrónico</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Phone">Llamada telefónica</option>
                  <option value="InPerson">Conversar en persona en la iglesia</option>
                </select>
              </div>
            </div>

            @if (needsContactValue()) {
              <div class="field">
                <label for="care-contact-value">
                  {{ preferredContactMethod() === 'Email' ? 'Correo electrónico' : 'Número de teléfono / WhatsApp' }}
                </label>
                <input
                  id="care-contact-value"
                  name="contactValue"
                  [type]="preferredContactMethod() === 'Email' ? 'email' : 'tel'"
                  class="input"
                  maxlength="200"
                  [placeholder]="preferredContactMethod() === 'Email' ? 'tucorreo@ejemplo.com' : '099 000 0000'"
                  [ngModel]="contactValue()"
                  (ngModelChange)="contactValue.set($event)" />
              </div>
            }
          }

          <div class="field">
            <label for="care-message">Cuéntanos qué estás atravesando o cómo podemos orar por ti</label>
            <textarea
              id="care-message"
              name="message"
              class="input care-textarea"
              rows="5"
              minlength="10"
              maxlength="3000"
              required
              placeholder="Escribe con libertad y tranquilidad..."
              [ngModel]="message()"
              (ngModelChange)="message.set($event)"></textarea>
            <span class="field-hint">{{ message().trim().length }} / 3000 caracteres</span>
          </div>

          @if (requiresTurnstile() && turnstileSiteKey()) {
            <div class="turnstile-box">
              <div #turnstileContainer></div>
            </div>
          }

          @if (errorMessage()) {
            <app-error-banner [message]="errorMessage()" />
          }

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" [disabled]="submitting()">
              @if (submitting()) {
                <app-loader size="xs" tone="inherit" />
                <span>Enviando solicitud...</span>
              } @else {
                <span>Enviar solicitud confidencial</span>
              }
            </button>
          </div>
        </form>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .care-form-surface {
      width: 100%;
    }

    .care-textarea {
      resize: vertical;
      min-height: 124px;
    }

    .field-hint {
      font-size: 0.78rem;
      color: var(--text-secondary);
      text-align: right;
    }

    .turnstile-box {
      min-height: 68px;
    }

    .form-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding-top: var(--space-1);
    }

    .care-confirmation {
      border-top: 1px solid var(--border-subtle);
      padding: var(--space-6) 0;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .confirmation-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.35rem, 2vw, 1.65rem);
      color: var(--text-heading);
    }

    .confirmation-text {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.72;
      max-width: 58ch;
    }
  `]
})
export class CareRequestFormComponent implements AfterViewInit {
  private readonly api = inject(PublicCareApiService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  readonly initialRequestType = input<CareRequestType>('PrayerRequest');
  readonly topicSlug = input<string | null>(null);
  readonly requiresTurnstile = input<boolean>(false);
  readonly turnstileSiteKey = input<string | null>(null);
  readonly theme = input<'light' | 'dark'>('light');

  private readonly turnstileContainer = viewChild<ElementRef<HTMLElement>>('turnstileContainer');

  protected readonly requestTypeOptions = CARE_REQUEST_TYPE_OPTIONS;
  protected readonly requestType = signal<CareRequestType>('PrayerRequest');
  protected readonly requesterName = signal('');
  protected readonly isAnonymous = signal(false);
  protected readonly preferredContactMethod = signal<ContactPreference>('None');
  protected readonly contactValue = signal('');
  protected readonly message = signal('');
  protected readonly turnstileToken = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly submittedMessage = signal<string | null>(null);

  private widgetId: string | null = null;
  private renderedTheme: 'light' | 'dark' | null = null;

  constructor() {
    effect(() => {
      this.requestType.set(this.initialRequestType());
    });

    effect(() => {
      const currentTheme = this.theme();
      if (this.requiresTurnstile() && this.turnstileSiteKey() && !this.submittedMessage()) {
        if (this.widgetId && this.renderedTheme && this.renderedTheme !== currentTheme) {
          this.removeTurnstileWidget();
        }
        queueMicrotask(() => this.ensureTurnstileRendered());
      }
    });

    this.destroyRef.onDestroy(() => {
      this.removeTurnstileWidget();
    });
  }

  ngAfterViewInit(): void {
    if (this.requiresTurnstile() && this.turnstileSiteKey()) {
      this.ensureTurnstileRendered();
    }
  }

  protected needsContactValue(): boolean {
    const method = this.preferredContactMethod();
    return method === 'Email' || method === 'Phone' || method === 'WhatsApp';
  }

  protected onAnonymousToggle(checked: boolean): void {
    this.isAnonymous.set(checked);
    if (checked) {
      this.preferredContactMethod.set('None');
      this.contactValue.set('');
    }
  }

  protected onSubmit(): void {
    this.errorMessage.set(null);

    const trimmedMessage = this.message().trim();
    if (trimmedMessage.length < 10) {
      this.errorMessage.set('Por favor escribe al menos 10 caracteres contándonos cómo podemos ayudarte.');
      return;
    }

    if (!this.isAnonymous() && this.needsContactValue() && !this.contactValue().trim()) {
      this.errorMessage.set('Por favor ingresa tu correo o número de contacto para poder responderte.');
      return;
    }

    if (this.requiresTurnstile() && this.turnstileSiteKey() && !this.turnstileToken()) {
      this.errorMessage.set('Por favor completa la verificación de seguridad antes de enviar.');
      return;
    }

    this.submitting.set(true);
    this.api
      .submitRequest({
        requestType: this.requestType(),
        topicSlug: this.topicSlug(),
        requesterName: this.isAnonymous() ? null : this.requesterName().trim() || null,
        isAnonymous: this.isAnonymous(),
        preferredContactMethod: this.isAnonymous() ? 'None' : this.preferredContactMethod(),
        contactValue: this.isAnonymous() || !this.needsContactValue() ? null : this.contactValue().trim(),
        message: trimmedMessage,
        urgencyLevel: this.requestType() === 'UrgentSupport' ? 'High' : 'Normal',
        turnstileToken: this.turnstileToken()
      })
      .subscribe({
        next: (response) => {
          this.submitting.set(false);
          this.submittedMessage.set(response.confirmationMessage);
          this.turnstileToken.set(null);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          const problem = err as Partial<ProblemDetailsError> | null;
          const message =
            problem && typeof problem.detail === 'string' && problem.detail.trim().length > 0
              ? problem.detail
              : 'No se pudo enviar tu solicitud en este momento. Intenta nuevamente.';
          this.errorMessage.set(message);
          this.resetTurnstile();
        }
      });
  }

  protected resetForm(): void {
    this.submittedMessage.set(null);
    this.message.set('');
    this.errorMessage.set(null);
    this.turnstileToken.set(null);
    this.widgetId = null;
    queueMicrotask(() => this.ensureTurnstileRendered());
  }

  private ensureTurnstileRendered(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const siteKey = this.turnstileSiteKey();
    const container = this.turnstileContainer()?.nativeElement;
    if (!siteKey || !container || this.widgetId) {
      return;
    }

    const render = (): void => {
      if (!window.turnstile || this.widgetId) {
        return;
      }
      const activeTheme = this.theme();
      this.renderedTheme = activeTheme;
      this.widgetId = window.turnstile.render(container, {
        sitekey: siteKey,
        action: 'pastoral_care_request',
        theme: activeTheme,
        language: 'es',
        callback: (token: string) => this.turnstileToken.set(token),
        'expired-callback': () => this.turnstileToken.set(null),
        'error-callback': () => this.turnstileToken.set(null)
      });
    };

    if (window.turnstile) {
      render();
      return;
    }

    const existing = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', render, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = TURNSTILE_SCRIPT_ID;
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', render, { once: true });
    document.head.appendChild(script);
  }

  private resetTurnstile(): void {
    if (isPlatformBrowser(this.platformId) && this.widgetId && window.turnstile) {
      window.turnstile.reset(this.widgetId);
      this.turnstileToken.set(null);
    }
  }

  private removeTurnstileWidget(): void {
    if (isPlatformBrowser(this.platformId) && this.widgetId && window.turnstile) {
      window.turnstile.remove(this.widgetId);
    }
    this.widgetId = null;
    this.renderedTheme = null;
    this.turnstileToken.set(null);
  }
}
