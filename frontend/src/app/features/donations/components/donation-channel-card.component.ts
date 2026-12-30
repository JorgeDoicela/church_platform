import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, HostListener, PLATFORM_ID, computed, inject, input, signal } from '@angular/core';
import {
  PublicDonationChannel,
  getAccountTypeLabel,
  getChannelTypeLabel
} from '../models/donations.models';

@Component({
  selector: 'app-donation-channel-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="channel-card" [class.has-qr]="!!channel().qrImageUrl">
      <div class="channel-details">
        <div class="channel-header">
          @if (showChannelType() || showPrimaryBadge()) {
            <div class="channel-kicker">
              @if (showChannelType()) {
                <span class="public-eyebrow">{{ channelTypeLabel() }}</span>
              }
              @if (showChannelType() && showPrimaryBadge()) {
                <span class="kicker-sep" aria-hidden="true">&middot;</span>
              }
              @if (showPrimaryBadge()) {
                <span class="primary-label font-heading">Cuenta principal</span>
              }
            </div>
          }
          <h3 class="channel-title">{{ channel().title }}</h3>
          @if (bankSummary(); as summary) {
            <p class="channel-bank">{{ summary }}</p>
          }
        </div>

        @if (channel().accountNumber || channel().accountHolderName || channel().accountHolderDocument) {
          <dl class="account-grid">
            @if (channel().accountNumber) {
              <div class="account-row">
                <div class="account-copy">
                  <dt>Número de cuenta</dt>
                  <dd class="mono account-number">{{ channel().accountNumber }}</dd>
                </div>
                <button
                  type="button"
                  class="copy-inline-btn font-heading"
                  [class.is-copied]="copiedField() === 'account'"
                  (click)="copyText('account', channel().accountNumber)"
                  [attr.aria-label]="'Copiar número de cuenta ' + channel().accountNumber">
                  {{ copiedField() === 'account' ? 'Copiado' : 'Copiar' }}
                </button>
              </div>
            }

            @if (channel().accountHolderName) {
              <div class="account-row">
                <div class="account-copy">
                  <dt>Titular</dt>
                  <dd>{{ channel().accountHolderName }}</dd>
                </div>
                <button
                  type="button"
                  class="copy-inline-btn font-heading"
                  [class.is-copied]="copiedField() === 'holder'"
                  (click)="copyText('holder', channel().accountHolderName)"
                  aria-label="Copiar nombre del titular">
                  {{ copiedField() === 'holder' ? 'Copiado' : 'Copiar' }}
                </button>
              </div>
            }

            @if (channel().accountHolderDocument) {
              <div class="account-row">
                <div class="account-copy">
                  <dt>RUC / Cédula</dt>
                  <dd class="mono">{{ channel().accountHolderDocument }}</dd>
                </div>
                <button
                  type="button"
                  class="copy-inline-btn font-heading"
                  [class.is-copied]="copiedField() === 'doc'"
                  (click)="copyText('doc', channel().accountHolderDocument)"
                  aria-label="Copiar RUC o cédula del titular">
                  {{ copiedField() === 'doc' ? 'Copiado' : 'Copiar' }}
                </button>
              </div>
            }
          </dl>
        }

        @if (channel().instructions) {
          <p class="channel-instructions">{{ channel().instructions }}</p>
        }

        @if (channel().externalUrl) {
          <div class="channel-actions">
            <a class="btn btn-secondary btn-sm" [href]="channel().externalUrl" target="_blank" rel="noopener noreferrer">
              Ir al enlace de pago
            </a>
          </div>
        }
      </div>

      @if (channel().qrImageUrl; as qrUrl) {
        <div class="qr-column">
          <button
            type="button"
            class="qr-frame"
            (click)="qrExpanded.set(true)"
            [attr.aria-label]="'Ampliar código QR de ' + channel().title">
            <img
              class="qr-image"
              [src]="qrUrl"
              [alt]="'Código QR para donar mediante ' + channel().title"
              width="220"
              height="220"
              loading="lazy"
              decoding="async" />
          </button>
        </div>
      }
    </article>

    @if (qrExpanded() && channel().qrImageUrl) {
      <div
        class="qr-modal-backdrop"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="'Código QR ampliado de ' + channel().title"
        (click)="qrExpanded.set(false)">
        <div class="qr-modal-card" (click)="$event.stopPropagation()">
          <div class="qr-modal-header">
            <h4 class="qr-modal-title">{{ channel().title }}</h4>
            <button
              type="button"
              class="qr-close-btn"
              aria-label="Cerrar código QR ampliado"
              (click)="qrExpanded.set(false)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div class="qr-modal-frame">
            <img
              class="qr-modal-image"
              [src]="channel().qrImageUrl"
              [alt]="'Código QR ampliado para ' + channel().title" />
          </div>
          @if (channel().accountNumber) {
            <p class="qr-modal-account mono">{{ channel().bankName }} &middot; {{ channel().accountNumber }}</p>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }

    .channel-card {
      padding: var(--space-2) 0;
      display: grid;
      grid-template-columns: 1fr;
      gap: clamp(1.75rem, 3.5vw, 3.25rem);
      align-items: center;
    }

    .channel-card.has-qr {
      grid-template-columns: minmax(0, 1.25fr) minmax(260px, 0.75fr);
    }

    .channel-details { display: flex; flex-direction: column; gap: var(--space-4); min-width: 0; }
    .channel-header { display: flex; flex-direction: column; gap: var(--space-1); }

    .channel-kicker {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .kicker-sep { color: var(--border-strong); }

    .primary-label {
      font-size: var(--text-xs);
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--accent-link);
    }

    .channel-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: clamp(1.55rem, 2.4vw, 2rem);
      font-weight: 700;
      letter-spacing: var(--tracking-heading);
      color: var(--text-heading);
    }

    .channel-bank { margin: 0; font-size: 0.98rem; color: var(--text-secondary); }

    .account-grid {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .account-row {
      display: flex;
      align-items: flex-end;
      justify-content: flex-start;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-4);
      padding: 0.25rem 0;
    }

    .account-copy { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
    .account-copy dt { font-size: 0.82rem; font-weight: 600; color: var(--text-secondary); }
    .account-copy dd { margin: 0; font-size: 1.06rem; font-weight: 600; color: var(--text-primary); word-break: break-word; }
    .account-number { font-size: clamp(1.2rem, 1.6vw, 1.4rem); letter-spacing: 0.02em; }

    .copy-inline-btn {
      flex-shrink: 0;
      border: 0;
      background: transparent;
      padding: 0.3rem 0.25rem;
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--accent-link);
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .copy-inline-btn:hover {
      color: var(--accent-link-hover);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .copy-inline-btn.is-copied {
      color: var(--accent-gold-text);
    }

    .channel-instructions { margin: 0; max-width: 52ch; font-size: 0.98rem; line-height: 1.65; color: var(--text-secondary); }
    .channel-actions { display: flex; flex-wrap: wrap; gap: var(--space-3); padding-top: var(--space-1); }

    .qr-column {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
      text-align: center;
    }

    /* Fondo blanco puro incluso en modo oscuro para garantizar lectura fiable del QR */
    .qr-frame {
      background-color: #ffffff;
      padding: 1rem;
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
      box-shadow: var(--shadow-sm);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: zoom-in;
      transition: transform var(--transition-fast), box-shadow var(--transition-fast);
    }

    .qr-frame:hover,
    .qr-frame:focus-visible {
      transform: scale(1.02);
      box-shadow: var(--shadow-md);
    }

    .qr-image { display: block; width: 240px; height: 240px; object-fit: contain; }

    .qr-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 90;
      background: rgba(4, 15, 38, 0.72);
      backdrop-filter: blur(6px);
      display: grid;
      place-items: center;
      padding: var(--space-4);
    }

    .qr-modal-card {
      width: min(420px, 100%);
      background-color: var(--surface-card);
      border-radius: var(--radius-xl);
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
      box-shadow: var(--shadow-md);
    }

    .qr-modal-header { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
    .qr-modal-title { margin: 0; font-size: 1.05rem; color: var(--text-heading); }

    .qr-close-btn {
      width: 32px;
      height: 32px;
      border: 0;
      padding: 0;
      background: transparent;
      color: var(--text-secondary);
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .qr-close-btn:hover { color: var(--text-primary); }
    .qr-close-btn svg { width: 18px; height: 18px; }

    .qr-modal-frame { background-color: #ffffff; padding: 1.25rem; border-radius: var(--radius-lg); }
    .qr-modal-image { display: block; width: min(300px, 72vw); height: min(300px, 72vw); object-fit: contain; }
    .qr-modal-account { margin: 0; font-size: 0.9rem; color: var(--text-secondary); text-align: center; }

    @media (max-width: 820px) {
      .channel-card.has-qr { grid-template-columns: 1fr; }

      .qr-column {
        padding-top: var(--space-2);
      }
    }
  `]
})
export class DonationChannelCardComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private copyTimerId: ReturnType<typeof setTimeout> | null = null;

  readonly channel = input.required<PublicDonationChannel>();

  protected readonly copiedField = signal<string | null>(null);
  protected readonly qrExpanded = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.copyTimerId !== null) {
        clearTimeout(this.copyTimerId);
        this.copyTimerId = null;
      }
    });
  }

  @HostListener('document:keydown.escape')
  protected onEscapeKey(): void {
    if (this.qrExpanded()) {
      this.qrExpanded.set(false);
    }
  }

  protected readonly showChannelType = computed(() =>
    Boolean(this.channel().publicVisibility?.showChannelType)
  );

  protected readonly showPrimaryBadge = computed(() =>
    this.channel().isPrimary && Boolean(this.channel().publicVisibility?.showPrimaryBadge)
  );

  protected readonly channelTypeLabel = computed(() =>
    getChannelTypeLabel(this.channel().channelType)
  );

  protected readonly bankSummary = computed(() => {
    const c = this.channel();
    const visibility = c.publicVisibility;
    if (!visibility) {
      return null;
    }

    const parts: string[] = [];
    if (visibility.showBankName && c.bankName) {
      parts.push(c.bankName);
    }
    if (visibility.showAccountType) {
      parts.push(getAccountTypeLabel(c.accountType));
    }

    const base = parts.join(' · ');
    if (visibility.showCurrency && c.currencyCode) {
      return base ? `${base} (${c.currencyCode})` : c.currencyCode;
    }

    return base || null;
  });

  protected copyText(field: string, value: string): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }
    navigator.clipboard
      .writeText(value)
      .then(() => {
        this.copiedField.set(field);
        if (this.copyTimerId !== null) {
          clearTimeout(this.copyTimerId);
        }
        this.copyTimerId = setTimeout(() => {
          if (this.copiedField() === field) {
            this.copiedField.set(null);
          }
          this.copyTimerId = null;
        }, 2200);
      })
      .catch(() => {
        // Clipboard permission denied or unavailable in non-secure context.
      });
  }
}
