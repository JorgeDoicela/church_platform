import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, inject, input, signal } from '@angular/core';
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
          <div class="channel-eyebrow-row">
            <span class="eyebrow">{{ channelTypeLabel() }}</span>
            @if (channel().isPrimary) {
              <span class="primary-badge">Cuenta principal</span>
            }
          </div>
          <h3 class="channel-title">{{ channel().title }}</h3>
          @if (channel().bankName) {
            <p class="channel-bank">{{ channel().bankName }} &middot; {{ accountTypeLabel() }} ({{ channel().currencyCode }})</p>
          }
        </div>

        @if (channel().accountNumber || channel().accountHolderName || channel().accountHolderDocument) {
          <dl class="account-grid">
            @if (channel().accountNumber) {
              <div class="account-row">
                <div class="account-copy">
                  <dt>Número de cuenta / llave</dt>
                  <dd class="mono account-number">{{ channel().accountNumber }}</dd>
                </div>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm copy-btn"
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
                  class="btn btn-secondary btn-sm copy-btn"
                  (click)="copyText('holder', channel().accountHolderName)"
                  aria-label="Copiar nombre del titular">
                  {{ copiedField() === 'holder' ? 'Copiado' : 'Copiar' }}
                </button>
              </div>
            }

            @if (channel().accountHolderDocument) {
              <div class="account-row">
                <div class="account-copy">
                  <dt>NIT / Documento</dt>
                  <dd class="mono">{{ channel().accountHolderDocument }}</dd>
                </div>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm copy-btn"
                  (click)="copyText('doc', channel().accountHolderDocument)"
                  aria-label="Copiar NIT o documento del titular">
                  {{ copiedField() === 'doc' ? 'Copiado' : 'Copiar' }}
                </button>
              </div>
            }
          </dl>
        }

        @if (channel().instructions) {
          <p class="channel-instructions">{{ channel().instructions }}</p>
        }

        <div class="channel-actions">
          @if (channel().accountNumber) {
            <button
              type="button"
              class="btn btn-primary btn-sm"
              (click)="copyAllDetails()">
              {{ copiedField() === 'all' ? 'Datos copiados al portapapeles' : 'Copiar todos los datos' }}
            </button>
          }

          @if (channel().externalUrl) {
            <a
              class="btn btn-secondary btn-sm"
              [href]="channel().externalUrl"
              target="_blank"
              rel="noopener noreferrer">
              Ir al enlace de pago
            </a>
          }
        </div>
      </div>

      @if (channel().qrImageUrl; as qrUrl) {
        <div class="qr-column">
          <div class="qr-frame">
            <img
              class="qr-image"
              [src]="qrUrl"
              [alt]="'Código QR para donar mediante ' + channel().title"
              width="220"
              height="220"
              loading="lazy"
              decoding="async" />
          </div>
          <p class="qr-caption">Escanea este código QR desde tu aplicación bancaria</p>
          <div class="qr-actions">
            <button type="button" class="btn btn-secondary btn-sm" (click)="qrExpanded.set(true)">
              Ampliar QR
            </button>
            <a
              class="btn btn-secondary btn-sm"
              [href]="qrUrl"
              [attr.download]="'qr-' + channel().id + '.webp'">
              Descargar QR
            </a>
          </div>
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
              class="btn btn-secondary btn-sm"
              (click)="qrExpanded.set(false)">
              Cerrar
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
    .channel-card {
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-md);
      padding: clamp(1.5rem, 3vw, 2.25rem);
      display: grid;
      grid-template-columns: 1fr;
      gap: clamp(1.5rem, 3vw, 2.5rem);
      align-items: center;
    }

    .channel-card.has-qr {
      grid-template-columns: minmax(0, 1.35fr) minmax(240px, 0.85fr);
    }

    .channel-details {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      min-width: 0;
    }

    .channel-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .channel-eyebrow-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .primary-badge {
      display: inline-flex;
      align-items: center;
      padding: 0.2rem 0.7rem;
      border-radius: var(--radius-pill);
      background-color: var(--accent-gold);
      color: var(--brand-navy);
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.04em;
    }

    .channel-title {
      margin: 0;
      font-size: clamp(1.25rem, 2vw, 1.55rem);
      color: var(--text-primary);
    }

    .channel-bank {
      margin: 0;
      font-size: 0.92rem;
      color: var(--text-secondary);
    }

    .account-grid {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .account-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: 0.75rem 1rem;
      border-radius: var(--radius-md);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
    }

    .account-copy {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      min-width: 0;
    }

    .account-copy dt {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .account-copy dd {
      margin: 0;
      font-size: 0.98rem;
      font-weight: 600;
      color: var(--text-primary);
      word-break: break-word;
    }

    .account-number {
      font-size: 1.08rem;
      letter-spacing: 0.02em;
    }

    .copy-btn {
      flex-shrink: 0;
    }

    .channel-instructions {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.6;
      color: var(--text-secondary);
    }

    .channel-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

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
    }

    .qr-image {
      display: block;
      width: 220px;
      height: 220px;
      object-fit: contain;
    }

    .qr-caption {
      margin: 0;
      max-width: 240px;
      font-size: 0.84rem;
      line-height: 1.45;
      color: var(--text-secondary);
    }

    .qr-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-2);
    }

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
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-xl);
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
      box-shadow: var(--shadow-md);
    }

    .qr-modal-header {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .qr-modal-title {
      margin: 0;
      font-size: 1.05rem;
      color: var(--text-primary);
    }

    .qr-modal-frame {
      background-color: #ffffff;
      padding: 1.25rem;
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
    }

    .qr-modal-image {
      display: block;
      width: min(300px, 72vw);
      height: min(300px, 72vw);
      object-fit: contain;
    }

    .qr-modal-account {
      margin: 0;
      font-size: 0.9rem;
      color: var(--text-secondary);
      text-align: center;
    }

    @media (max-width: 820px) {
      .channel-card.has-qr {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DonationChannelCardComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly channel = input.required<PublicDonationChannel>();

  protected readonly copiedField = signal<string | null>(null);
  protected readonly qrExpanded = signal(false);

  protected readonly channelTypeLabel = computed(() =>
    getChannelTypeLabel(this.channel().channelType)
  );

  protected readonly accountTypeLabel = computed(() =>
    getAccountTypeLabel(this.channel().accountType)
  );

  protected copyText(field: string, value: string): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }
    navigator.clipboard.writeText(value).then(() => {
      this.copiedField.set(field);
      setTimeout(() => {
        if (this.copiedField() === field) {
          this.copiedField.set(null);
        }
      }, 2200);
    });
  }

  protected copyAllDetails(): void {
    const c = this.channel();
    const lines = [
      c.title,
      c.bankName ? `Entidad: ${c.bankName} (${this.accountTypeLabel()} - ${c.currencyCode})` : '',
      c.accountNumber ? `Cuenta / Llave: ${c.accountNumber}` : '',
      c.accountHolderName ? `Titular: ${c.accountHolderName}` : '',
      c.accountHolderDocument ? `NIT / Documento: ${c.accountHolderDocument}` : ''
    ].filter(Boolean);

    this.copyText('all', lines.join('\n'));
  }
}
